from rest_framework import serializers
from students.models import Student, AttendanceRecord

class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = '__all__'

class AttendanceRecordSerializer(serializers.ModelSerializer):
    student_name = serializers.ReadOnlyField(source='student.name')
    
    class Meta:
        model = AttendanceRecord
        fields = ['id', 'student', 'timestamp', 'status', 'student_name']