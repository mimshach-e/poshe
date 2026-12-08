import hashlib
import hmac
import json
from decimal import Decimal

from django.test import override_settings
from rest_framework.test import APITestCase

from orders.models import Order
from .models import Payment

SECRET = "test-paystack-secret"


@override_settings(PAYSTACK_SECRET_KEY=SECRET)
class PaystackWebhookTests(APITestCase):
    def setUp(self):
        self.order = Order.objects.create(
            total_amount=Decimal("100.00"),
            subtotal=Decimal("92.60"),
            shipping_cost=Decimal("0.00"),
            tax_amount=Decimal("7.40"),
            email="buyer@example.com",
        )
        self.payment = Payment.objects.create(
            order=self.order,
            payment_method="paystack",
            paystack_reference="ref-123",
            amount=Decimal("100.00"),
            currency="GHS",
        )

    def post_webhook(self, payload, signature):
        body = json.dumps(payload).encode("utf-8")
        return self.client.post(
            "/api/payments/paystack/webhook/",
            data=body,
            content_type="application/json",
            HTTP_X_PAYSTACK_SIGNATURE=signature,
        )

    def test_valid_signature_marks_order_paid(self):
        payload = {
            "event": "charge.success",
            "data": {"reference": "ref-123", "amount": 10000},
        }
        signature = hmac.new(
            SECRET.encode("utf-8"), json.dumps(payload).encode("utf-8"), hashlib.sha512
        ).hexdigest()

        response = self.post_webhook(payload, signature)

        self.assertEqual(response.status_code, 200)
        self.order.refresh_from_db()
        self.payment.refresh_from_db()
        self.assertEqual(self.order.status, "paid")
        self.assertEqual(self.payment.status, "completed")

    def test_invalid_signature_is_rejected(self):
        payload = {
            "event": "charge.success",
            "data": {"reference": "ref-123", "amount": 10000},
        }

        response = self.post_webhook(payload, "not-a-valid-signature")

        self.assertEqual(response.status_code, 401)
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, "pending")

    def test_amount_mismatch_does_not_mark_paid(self):
        payload = {
            "event": "charge.success",
            "data": {"reference": "ref-123", "amount": 1},
        }
        signature = hmac.new(
            SECRET.encode("utf-8"), json.dumps(payload).encode("utf-8"), hashlib.sha512
        ).hexdigest()

        response = self.post_webhook(payload, signature)

        self.assertEqual(response.status_code, 200)
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, "pending")
