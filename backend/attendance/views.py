from django.shortcuts import render

# backend/attendance/views.py
from rest_framework import viewsets
from students.models import Student, AttendanceRecord  
from .serializers import StudentSerializer, AttendanceRecordSerializer


class StudentViewSet(viewsets.ModelViewSet):
    queryset = Student.objects.all()
    serializer_class = StudentSerializer

class AttendanceRecordViewSet(viewsets.ModelViewSet):
    queryset = AttendanceRecord.objects.all().order_by('-timestamp')
    serializer_class = AttendanceRecordSerializer
