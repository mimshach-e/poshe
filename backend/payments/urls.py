from django.urls import path
from . import views

urlpatterns = [
    path("fx-rates/", views.fx_rates, name="fx-rates"),
    path("create-checkout-session/", views.create_checkout_session, name="create-checkout"),
    path("webhook/", views.stripe_webhook, name="stripe-webhook"),
    path("success/", views.checkout_success, name="checkout-success"),
    path("paystack/initialize/", views.paystack_initialize, name="paystack-initialize"),
    path("paystack/verify/", views.paystack_verify, name="paystack-verify"),
    path("paystack/webhook/", views.paystack_webhook, name="paystack-webhook"),
]
