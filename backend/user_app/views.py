from django.shortcuts import render
from django.contrib.auth import authenticate, login, logout
from .serializers import Client, ClientSerializer, Token
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status as s
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated, AllowAny

"""
You'll likely want about 4 classes in this views.py:
remember users are not CRUD so ensure to to allow for all user actions
"""

# Create your views here.
class Register(APIView):
  authentication_classes = []
  permission_classes = [AllowAny]
  
  def post(self, request):
    request_data = request.data.copy()
    client_serializer = ClientSerializer(
      data = request_data
    )
    client_serializer.is_valid(raise_exception=True)
    new_client = client_serializer.save()
    login(request, new_client)
    return Response(
      {"client":client_serializer.data["email"], "token":client_serializer.data["token"]},
      status=s.HTTP_201_CREATED
    )

class LogIn(APIView):
  authentication_classes = []
  permission_classes = [AllowAny]
  
  def post(self, request):
    email = request.data.get("email")
    password = request.data.get("password")
    
    errors = {}
    if not email:
      errors["email"] = ["Email is required."]
    if not password:
      errors["password"] = ["Password is required."]
    if errors:
      return Response (errors, status=s.HTTP_400_BAD_REQUEST)
    
    user = authenticate(request, email=email, password=password)
    if not user:
      return Response(
        {"detail":"No user matching credential or password"},
        status=s.HTTP_401_UNAUTHORIZED
      )
    login(request, user)  # activate login (start session)
    token, _ = Token.objects.get_or_create(user=user) # get token if existsor create
    return Response(
      {"client":user.email, "token":token.key},
      status=s.HTTP_200_OK
    )
  
class LogOut(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]
  
  def post(self, request):
    user = request.user
    user.auth_token.delete()
    logout(request)
    return Response(status=s.HTTP_204_NO_CONTENT)

class Me(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]
  
  def get(self, request):
    return Response(
      {"email":ClientSerializer(request.user).data["email"]}
    )
  
  def patch(self, request):
    ser = ClientSerializer(
      request.user,
      data = request.data,
      partial = True
    )
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(
      {"email":ser.data["email"]}
    )