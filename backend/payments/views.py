import hashlib
import hmac
import json
from decimal import Decimal

import requests
import stripe
from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from orders.models import Order
from .fx import convert_usd, get_usd_rates
from .models import Payment
from .serializers import CreateCheckoutSessionSerializer, PaystackInitializeSerializer

PAYSTACK_API = "https://api.paystack.co"


@api_view(["POST"])
@permission_classes([AllowAny])
def create_checkout_session(request):
    serializer = CreateCheckoutSessionSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if not settings.STRIPE_SECRET_KEY:
        return Response(
            {"error": "Stripe is not configured"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    order = get_object_or_404(Order, id=serializer.validated_data["order_id"])
    if order.status == "paid":
        return Response(
            {"error": "Order is already paid"}, status=status.HTTP_400_BAD_REQUEST
        )

    stripe.api_key = settings.STRIPE_SECRET_KEY

    try:
        session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[
                {
                    "price_data": {
                        "currency": "usd",
                        "product_data": {"name": f"Order #{order.id}"},
                        "unit_amount": int(order.total_amount * 100),
                    },
                    "quantity": 1,
                }
            ],
            mode="payment",
            success_url=f"{settings.FRONTEND_URL}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{settings.FRONTEND_URL}/checkout",
            metadata={"order_id": order.id},
        )
    except stripe.StripeError as exc:
        return Response(
            {"error": "Unable to start Stripe checkout", "details": str(exc)},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    Payment.objects.create(
        order=order,
        stripe_session_id=session.id,
        amount=order.total_amount,
        status="pending",
    )

    return Response({"url": session.url, "session_id": session.id})


@csrf_exempt
def stripe_webhook(request):
    payload = request.body
    sig_header = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except (ValueError, stripe.SignatureVerificationError):
        return HttpResponse(status=400)

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        order_id = session.get("metadata", {}).get("order_id")

        order = Order.objects.filter(id=order_id).first()
        if not order:
            return HttpResponse(status=200)

        expected_amount = int(order.total_amount * 100)
        if session.get("amount_total") not in (None, expected_amount):
            return HttpResponse(status=400)

        Payment.objects.filter(stripe_session_id=session["id"]).update(
            stripe_payment_intent_id=session.get("payment_intent") or "",
            status="completed",
        )
        Order.objects.filter(id=order.id).update(status="paid")

    return HttpResponse(status=200)


@api_view(["GET"])
@permission_classes([AllowAny])
def checkout_success(request):
    session_id = request.query_params.get("session_id")
    if not session_id:
        return Response({"error": "Missing session_id"}, status=400)

    try:
        payment = Payment.objects.get(stripe_session_id=session_id)
        order = payment.order
        return Response({
            "order_id": order.id,
            "status": order.status,
            "total": float(order.total_amount),
            "email": order.email,
        })
    except Payment.DoesNotExist:
        return Response({"error": "Payment not found"}, status=404)


@api_view(["GET"])
@permission_classes([AllowAny])
def fx_rates(request):
    """Return USD exchange rates so frontend and Paystack use the same conversion."""
    try:
        rates = get_usd_rates()
    except Exception:
        return Response({"error": "Could not fetch exchange rates"}, status=502)
    return Response({"base": "USD", "rates": rates})


@api_view(["POST"])
@permission_classes([AllowAny])
def paystack_initialize(request):
    serializer = PaystackInitializeSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if not settings.PAYSTACK_SECRET_KEY:
        return Response(
            {"error": "Paystack is not configured"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    order = get_object_or_404(Order, id=serializer.validated_data["order_id"])
    if order.status == "paid":
        return Response(
            {"error": "Order is already paid"}, status=status.HTTP_400_BAD_REQUEST
        )

    try:
        amount_ghs = convert_usd(order.total_amount, "GHS")
    except Exception:
        return Response(
            {"error": "Could not convert order total to GHS. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY,
        )
    amount_pesewas = int((amount_ghs * 100).quantize(Decimal("1")))

    payload = {
        "email": order.email,
        "amount": amount_pesewas,
        "currency": "GHS",
        "callback_url": f"{settings.FRONTEND_URL}/checkout/success",
        "channels": ["mobile_money"],
        "metadata": {"order_id": order.id, "amount_usd": str(order.total_amount), "amount_ghs": str(amount_ghs)},
    }

    phone = serializer.validated_data.get("phone_number")
    provider = serializer.validated_data.get("provider")
    if phone:
        payload["mobile_money"] = {"phone": phone}
        if provider:
            payload["mobile_money"]["provider"] = provider

    headers = {
        "Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}",
        "Content-Type": "application/json",
    }

    try:
        resp = requests.post(
            f"{PAYSTACK_API}/transaction/initialize",
            json=payload,
            headers=headers,
            timeout=30,
        )
    except requests.RequestException:
        return Response(
            {"error": "Paystack initialization failed"},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    if not resp.ok:
        return Response(
            {"error": "Paystack initialization failed", "details": resp.json().get("message", "")},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    data = resp.json()
    if not data.get("status"):
        return Response(
            {"error": data.get("message", "Paystack initialization failed")},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    Payment.objects.create(
        order=order,
        payment_method="paystack",
        paystack_reference=data["data"]["reference"],
        phone_number=phone or "",
        amount=amount_ghs,
        currency="GHS",
        status="pending",
    )

    return Response({
        "authorization_url": data["data"]["authorization_url"],
        "reference": data["data"]["reference"],
        "amount_ghs": str(amount_ghs),
        "amount_usd": str(order.total_amount),
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def paystack_verify(request):
    reference = request.query_params.get("reference")
    if not reference:
        return Response({"error": "Missing reference"}, status=400)

    if not settings.PAYSTACK_SECRET_KEY:
        return Response(
            {"error": "Paystack is not configured"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    headers = {"Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}"}

    try:
        resp = requests.get(
            f"{PAYSTACK_API}/transaction/verify/{reference}",
            headers=headers,
            timeout=30,
        )
    except requests.RequestException:
        return Response({"error": "Verification failed"}, status=502)

    if not resp.ok:
        return Response({"error": "Verification failed"}, status=502)

    data = resp.json()
    if not data.get("status"):
        return Response({"error": data.get("message", "Verification failed")}, status=502)

    tx_data = data["data"]
    status_str = tx_data.get("status")

    try:
        payment = Payment.objects.get(paystack_reference=reference)
    except Payment.DoesNotExist:
        return Response({"error": "Payment not found"}, status=404)

    expected_amount = int(payment.amount * 100)
    if tx_data.get("amount") not in (None, expected_amount):
        return Response({"error": "Amount mismatch"}, status=400)

    if status_str == "success":
        payment.status = "completed"
        payment.save()
        payment.order.status = "paid"
        payment.order.save()
    elif status_str == "failed":
        payment.status = "failed"
        payment.save()

    return Response({
        "order_id": payment.order.id,
        "status": payment.order.status,
        "total": float(payment.order.total_amount),
        "email": payment.order.email,
    })


@csrf_exempt
def paystack_webhook(request):
    secret = settings.PAYSTACK_SECRET_KEY
    if not secret:
        return HttpResponse(status=503)

    signature = request.headers.get("x-paystack-signature", "")
    expected = hmac.new(
        secret.encode("utf-8"), request.body, hashlib.sha512
    ).hexdigest()
    if not signature or not hmac.compare_digest(expected, signature):
        return HttpResponse(status=401)

    try:
        payload = json.loads(request.body)
    except (TypeError, ValueError):
        return HttpResponse(status=400)

    if payload.get("event") == "charge.success":
        data = payload.get("data", {})
        reference = data.get("reference")

        if reference:
            payment = Payment.objects.filter(paystack_reference=reference).first()
            if payment and data.get("amount") in (None, int(payment.amount * 100)):
                payment.status = "completed"
                payment.save(update_fields=["status"])
                Order.objects.filter(id=payment.order_id).update(status="paid")

    return HttpResponse(status=200)
