from .models import UserProfile
from django.shortcuts import render, get_object_or_404, redirect
from django.contrib import messages
from django.db import transaction
from .models import Product, Order, Cart, CartItem
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from rest_framework.authtoken.models import Token
from rest_framework import status
from rest_framework.decorators import authentication_classes, permission_classes
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
import json
from django.db import transaction
from django.contrib.auth import update_session_auth_hash

@login_required
def home(request):
    products = Product.objects.all()
    return render(request, 'market/home.html', {
        'products': products
    })

@login_required
def products_page(request):
    query = request.GET.get('q', '').strip()

    products = Product.objects.all()

    if query:
        search_word = query.rstrip('s')
        products = products.filter(name__icontains=search_word)

    return render(request, 'market/products.html', {
        'products': products,
        'query': query
    })


def place_order(request, product_id):
    if request.method == "POST":
        try:
            quantity = int(request.POST.get('quantity', 0))
        except (ValueError, TypeError):
            messages.error(request, "Please enter a valid quantity.")
            return redirect('home')

        with transaction.atomic():
            product = get_object_or_404(
                Product.objects.select_for_update(),
                id=product_id
            )

            if quantity <= 0:
                messages.error(request, "Enter a valid quantity.")
            elif quantity <= product.stock:
                product.stock -= quantity
                product.save()
                messages.success(request, "product added to cart successfully!")
            else:
                messages.error(
                    request,
                    f"Sorry! Only {product.stock} items available."
                )

    return redirect('home')

@login_required
def add_to_cart(request, product_id):
    product = get_object_or_404(Product, id=product_id)

    if request.method == "POST":
        try:
            quantity = int(request.POST.get('quantity', 1))
        except (ValueError, TypeError):
            quantity = 1

        if quantity <= 0:
            messages.error(request, "Invalid quantity.")
        elif quantity > product.stock:
            messages.error(request, f"Only {product.stock} items available.")
        else:
            cart = request.session.get('cart', {})
            key = str(product.id)
            new_quantity = cart.get(key, 0) + quantity

            if new_quantity > product.stock:
                messages.error(request, f"Only {product.stock} items available.")
            else:
                cart[key] = new_quantity
                request.session['cart'] = cart
                print("ADD TO CART FUNCTION RUNNING")
                messages.success(request, "Product added to cart successfully!")

    return redirect('products')

@login_required
def cart_view(request):
    cart = request.session.get('cart', {})
    products = Product.objects.filter(id__in=cart.keys())

    cart_items = []
    total = 0

    for product in products:
        quantity = cart.get(str(product.id), 0)
        subtotal = product.price * quantity
        total += subtotal

        cart_items.append({
            'product': product,
            'product_id': product.id,
            'quantity': quantity,
            'subtotal': subtotal
        })

    return render(request, 'market/cart.html', {
        'cart_items': cart_items,
        'total': total
    })
@login_required
def remove_from_cart(request, product_id):

    cart = request.session.get('cart', {})

    product_id = str(product_id)

    if product_id in cart:
        del cart[product_id]

    request.session['cart'] = cart

    messages.success(request, "Product removed from cart!")

    return redirect('cart')
@login_required
def checkout(request):
    cart = request.session.get('cart', {})

    if not cart:
        messages.error(request, "Your cart is empty!")
        return redirect('cart')

    if request.method == "POST":
        customer_name = request.POST.get('customer_name', '').strip()
        mobile = request.POST.get('mobile', '').strip()
        address = request.POST.get('address', '').strip()
        payment_method = request.POST.get('payment_method', '')

        if not customer_name or not mobile or not address or not payment_method:
            messages.error(request, "Please fill all details.")
            return redirect('checkout')

        if not mobile.isdigit() or len(mobile) != 10:
            messages.error(request, "Enter a valid 10-digit mobile number.")
            return redirect('checkout')

        try:
            with transaction.atomic():
                products = []
                total = 0

                for product_id, quantity in cart.items():
                    product = Product.objects.select_for_update().get(id=product_id)
                    quantity = int(quantity)

                    if quantity <= 0 or quantity > product.stock:
                        messages.error(
                            request,
                            f"Only {product.stock} items available for {product.name}."
                        )
                        return redirect('cart')

                    products.append((product, quantity))
                    total += product.price * quantity

                items = ", ".join(
                    f"{product.name} x {quantity}"
                    for product, quantity in products
                )

                Order.objects.create(
                    customer_name=customer_name,
                    mobile=mobile,
                    address=address,
                    payment_method=payment_method,
                    items=items,
                    total_amount=total
                )

                for product, quantity in products:
                    product.stock -= quantity
                    product.save()

            request.session['cart'] = {}
            messages.success(request, "Your order has been placed successfully!")

            return redirect('home')

        except (Product.DoesNotExist, ValueError):
            messages.error(request, "Invalid cart. Please try again.")
            return redirect('cart')

    return render(request, 'market/checkout.html')

@api_view(['GET'])
def hello_api(request):
    data = {
        'message': 'Welcome to Smart Shopping API',
        'status': 'success'
    }
    return Response(data)
def logout_view(request):
    logout(request)
    return redirect('/')
def login_page(request):

    if request.method == "POST":

        username = request.POST.get('username')
        password = request.POST.get('password')

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is not None:
            login(request, user)
            messages.success(request, "Login successful!")
            return redirect('/home/')

        else:
            messages.error(request, "Invalid username or password.")

    return render(request, 'market/login.html')
def register_page(request):

    if request.method == "POST":

        username = request.POST.get('username')
        email = request.POST.get('email')
        password = request.POST.get('password')
        confirm_password = request.POST.get('confirm_password')

        if password != confirm_password:
            messages.error(request, "Passwords do not match!")

        elif User.objects.filter(username=username).exists():
            messages.error(request, "Username already exists!")

        else:
            User.objects.create_user(
                username=username,
                email=email,
                password=password
            )

            messages.success(request, "Registration successful! Please login.")
            return redirect('/')

    return render(request, 'market/register.html')
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Product
from .serializers import ProductSerializer


@api_view(['GET'])
def product_api(request):

    products = Product.objects.all()

    serializer = ProductSerializer(products, many=True)

    return Response(serializer.data)

@api_view(['POST'])
def register_api(request):

    username = request.data.get('username')
    email = request.data.get('email')
    password = request.data.get('password')

    if not username or not email or not password:
        return Response(
            {"error": "All fields are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {"error": "Username already exists"},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password
    )

    return Response(
        {"message": "Registration successful"},
        status=status.HTTP_201_CREATED
    )

@api_view(['POST'])
def login_api(request):

    username = request.data.get('username')
    password = request.data.get('password')

    user = authenticate(
        request,
        username=username,
        password=password
    )

    if user is not None:

        token, created = Token.objects.get_or_create(user=user)

        return Response({
            "message": "Login successful",
            "token": token.key,
            "username": user.username
        })

    return Response(
        {"error": "Invalid username or password"},
        status=status.HTTP_401_UNAUTHORIZED
    )
@api_view(['POST'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def logout_api(request):

    request.user.auth_token.delete()

    return Response({
        "message": "Logout successful"
    })

@api_view(['GET'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cart_api(request):

    cart, created = Cart.objects.get_or_create(user=request.user)

    cart_items = CartItem.objects.filter(cart=cart)

    data = []

    for item in cart_items:
        product = item.product

        data.append({
            "id": item.id,
            "product_id": product.id,
            "name": product.name,
            "price": product.price,
            "stock": product.stock,
            "quantity": item.quantity,
            "image": request.build_absolute_uri(product.image.url)
            if product.image else None
        })

    return Response(data)


@api_view(['POST'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def add_to_cart_api(request):

    product_id = request.data.get('product_id')

    try:
        quantity = int(request.data.get('quantity', 1))
        product = Product.objects.get(id=product_id)
    except (ValueError, TypeError, Product.DoesNotExist):
        return Response(
            {"error": "Invalid product or quantity"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if quantity <= 0:
        return Response(
            {"error": "Invalid quantity"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if product.stock <= 0:
        return Response(
            {"error": "Product out of stock"},
            status=status.HTTP_400_BAD_REQUEST
        )

    cart, created = Cart.objects.get_or_create(user=request.user)

    cart_item, created = CartItem.objects.get_or_create(
        cart=cart,
        product=product,
        defaults={"quantity": quantity}
    )

    if not created:
        new_quantity = cart_item.quantity + quantity

        if new_quantity > product.stock:
            return Response(
                {"error": "Stock limit reached"},
                status=status.HTTP_400_BAD_REQUEST
            )

        cart_item.quantity = new_quantity
        cart_item.save()

    elif quantity > product.stock:
        cart_item.delete()
        return Response(
            {"error": "Not enough stock"},
            status=status.HTTP_400_BAD_REQUEST
        )

    return Response({
        "message": "Product added to cart successfully",
        "quantity": cart_item.quantity
    })


@api_view(['DELETE'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def remove_cart_item_api(request, product_id):

    cart = Cart.objects.filter(user=request.user).first()

    if cart is None:
        return Response(
            {"error": "Cart is empty"},
            status=status.HTTP_404_NOT_FOUND
        )

    deleted, details = CartItem.objects.filter(
        cart=cart,
        product_id=product_id
    ).delete()

    if deleted == 0:
        return Response(
            {"error": "Product not found in cart"},
            status=status.HTTP_404_NOT_FOUND
        )

    return Response({
        "message": "Product removed from cart"
    })

@api_view(['PATCH'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def update_cart_quantity_api(request, product_id):
    quantity = request.data.get('quantity')

    try:
        quantity = int(quantity)
        if quantity <= 0:
            return Response(
                {"error": "Quantity must be greater than zero"},
                status=status.HTTP_400_BAD_REQUEST
            )

        cart = Cart.objects.get(user=request.user)
        item = CartItem.objects.get(cart=cart, product_id=product_id)

        if quantity > item.product.stock:
            return Response(
                {"error": "Stock limit reached"},
                status=status.HTTP_400_BAD_REQUEST
            )

        item.quantity = quantity
        item.save()

        return Response({
            "message": "Quantity updated successfully",
            "quantity": item.quantity
        })

    except (ValueError, Cart.DoesNotExist, CartItem.DoesNotExist):
        return Response(
            {"error": "Invalid cart item or quantity"},
            status=status.HTTP_400_BAD_REQUEST
        )

@api_view(['POST'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def checkout_api(request):
    customer_name = request.data.get('customer_name')
    mobile = request.data.get('mobile')
    address = request.data.get('address')
    payment_method = request.data.get('payment_method')

    if not all([customer_name, mobile, address, payment_method]):
        return Response(
            {"error": "Please fill all checkout details"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not str(mobile).isdigit() or len(str(mobile)) != 10:
        return Response(
            {"error": "Enter a valid 10-digit mobile number"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with transaction.atomic():
            cart = Cart.objects.get(user=request.user)
            cart_items = list(
                CartItem.objects.select_related('product').filter(cart=cart)
            )

            if not cart_items:
                return Response(
                    {"error": "Your cart is empty"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            total = 0
            order_items = []

            for item in cart_items:
                if item.quantity > item.product.stock:
                    return Response(
                        {"error": f"Insufficient stock for {item.product.name}"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                total += item.product.price * item.quantity

                order_items.append({
                    "product_id": item.product.id,
                    "name": item.product.name,
                    "price": item.product.price,
                    "quantity": item.quantity
                })

            order = Order.objects.create(
                user=request.user,
                customer_name=customer_name,
                mobile=mobile,
                address=address,
                payment_method=payment_method,
                items=json.dumps(order_items),
                total_amount=total
            )

            for item in cart_items:
                item.product.stock -= item.quantity
                item.product.save()

            CartItem.objects.filter(cart=cart).delete()

        return Response({
            "message": "Order placed successfully",
            "order_id": order.id,
            "total_amount": total
        }, status=status.HTTP_201_CREATED)

    except Cart.DoesNotExist:
        return Response(
            {"error": "Your cart is empty"},
            status=status.HTTP_400_BAD_REQUEST
        )
@api_view(['GET'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def my_orders_api(request):

    orders = Order.objects.filter(
        user=request.user
    ).order_by('-order_date')

    order_list = []

    for order in orders:

        order_list.append({
            "id": order.id,
            "customer_name": order.customer_name,
            "items": json.loads(order.items),
            "total_amount": order.total_amount,
            "payment_method": order.payment_method,
            "status": order.status,
            "order_date": order.order_date,
        })

    return Response(order_list)
@api_view(['POST'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cancel_order_api(request, order_id):

    try:
        order = Order.objects.get(
            id=order_id,
            user=request.user
        )

    except Order.DoesNotExist:
        return Response(
            {"error": "Order not found"},
            status=404
        )

    if order.status != "Pending":
        return Response(
            {"error": "Only Pending orders can be cancelled"},
            status=400
        )

    order.status = "Cancelled"
    order.save()

    return Response({
        "message": "Order cancelled successfully",
        "status": order.status
    })
@api_view(['GET', 'PUT'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def profile_api(request):
    user = request.user
    profile, created = UserProfile.objects.get_or_create(user=user)

    if request.method == 'PUT':
        user.username = request.data.get('username', user.username)
        user.email = request.data.get('email', user.email)
        user.first_name = request.data.get('first_name', user.first_name)
        user.last_name = request.data.get('last_name', user.last_name)

        user.save()

        if 'profile_picture' in request.FILES:
            profile.profile_picture = request.FILES['profile_picture']
            profile.save()

    return Response({
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "profile_picture": (
            request.build_absolute_uri(profile.profile_picture.url)
            if profile.profile_picture else None
        )
    })
@api_view(['POST'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def change_password(request):
    user = request.user

    old_password = request.data.get('old_password')
    new_password = request.data.get('new_password')

    if not user.check_password(old_password):
        return Response(
            {"error": "Current password is incorrect"},
            status=400
        )

    if not new_password or len(new_password) < 8:
        return Response(
            {"error": "New password must be at least 8 characters"},
            status=400
        )

    user.set_password(new_password)
    user.save()

    update_session_auth_hash(request, user)

    return Response({
        "message": "Password changed successfully"
    })