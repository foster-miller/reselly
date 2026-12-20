from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('user_app.urls')),
    # path('api/v1/research/', include('research_app.urls')),
    # path('api/v1/inventory/', include('inventory_app.urls')),
    # path('api/v1/market/', include('market_app.urls')),
]
