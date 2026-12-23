from django.contrib import admin
from .models import Product, Order

admin.site.register(Product)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'customer_name',
        'total_amount',
        'status',
        'order_date'
    )

    list_filter = ('status',)

    list_editable = ('status',)