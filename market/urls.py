
from django.urls import path
from . import views

urlpatterns = [

    # Login and Registration
    path('', views.login_page, name='login'),
    path('register/', views.register_page, name='register'),

    # Shopping pages
    path('home/', views.home, name='home'),
    path('products/', views.products_page, name='products'),
    path('cart/', views.cart_view, name='cart'),

    # Cart operations
    path('add-to-cart/<int:product_id>/', views.add_to_cart, name='add_to_cart'),
    path('remove-from-cart/<int:product_id>/', views.remove_from_cart, name='remove_from_cart'),

    # Checkout
    path('checkout/', views.checkout, name='checkout'),

    # API
    path('api/hello/', views.hello_api, name='hello_api'),
    path('api/products/', views.product_api, name='product_api'),
    path('api/register/', views.register_api, name='register_api'),
    path('api/login/', views.login_api, name='login_api'),
    path('api/logout/', views.logout_api, name='logout_api'),
    path('api/cart/', views.cart_api, name='cart_api'),

    path('api/cart/add/', views.add_to_cart_api, name='add_to_cart_api'),

    path(
        'api/cart/remove/<int:product_id>/',
        views.remove_cart_item_api,
        name='remove_cart_item_api'
    ),
    path(
    'api/cart/update/<int:product_id>/',
    views.update_cart_quantity_api,
    name='update_cart_quantity_api'
),
path('api/checkout/', views.checkout_api, name='checkout_api'),
path('api/profile/', views.profile_api, name='profile_api'),
path('api/change-password/', views.change_password, name='change_password'),
path('api/my-orders/', views.my_orders_api, name='my_orders_api'),
path('api/cancel-order/<int:order_id>/', views.cancel_order_api, name='cancel_order_api'),
    # Logout
    path('logout/', views.logout_view, name='logout'),
    
   

]
