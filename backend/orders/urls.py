from django.urls import path
from . import views

urlpatterns = [
    path("cart/", views.cart_detail, name="cart-detail"),
    path("cart/add/", views.cart_add_item, name="cart-add"),
    path("cart/update/", views.cart_update_item, name="cart-update"),
    path("cart/remove/<int:item_id>/", views.cart_remove_item, name="cart-remove"),
    path("create/", views.create_order, name="order-create"),
    path("", views.order_list, name="order-list"),
    path("<int:order_id>/", views.order_detail, name="order-detail"),
    # Admin order management
    path("admin/", views.admin_orders, name="admin-orders"),
    path("admin/<int:order_id>/", views.admin_order_detail, name="admin-order-detail"),
    # Admin stats
    path("admin/stats/", views.admin_stats, name="admin-stats"),
]
