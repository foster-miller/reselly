from django.urls import path
from .views import Register, LogIn, LogOut, Me

urlpatterns = [
    path("register/", Register.as_view(), name='register'),
    path("logout/", LogOut.as_view(), name='logout'),
    path("login/", LogIn.as_view(), name='login'),
    path("me/", Me.as_view(), name='me')
]
