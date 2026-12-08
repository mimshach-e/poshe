from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"categories", views.CategoryViewSet)
router.register(r"products", views.ProductViewSet)

urlpatterns = [
    path("", include(router.urls)),
    # Admin product/category management
    path("admin/categories/", views.admin_categories, name="admin-categories"),
    path(
        "admin/categories/<slug:slug>/",
        views.admin_category_detail,
        name="admin-category-detail",
    ),
    path("admin/products/", views.admin_products, name="admin-products"),
    path(
        "admin/products/<slug:slug>/",
        views.admin_product_detail,
        name="admin-product-detail",
    ),
    path(
        "admin/products/<slug:slug>/upload-image/",
        views.admin_product_upload_image,
        name="admin-product-upload-image",
    ),
]
