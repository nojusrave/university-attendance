from django.db import models

class Student(models.Model):
    name = models.CharField(max_length=100)
    student_id = models.CharField(max_length=20, unique=True)
    course = models.CharField(max_length=150)
    
    
    face_encoding = models.JSONField(default=list, blank=True)
    profile_picture = models.ImageField(upload_to='student_faces/', null=True, blank=True)

    def __str__(self):
        return f"{self.name} ({self.student_id})"

class AttendanceRecord(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='logs')
    timestamp = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=50, default="PRESENT")

    def __str__(self):
        return f"{self.student.name} marked {self.status} at {self.timestamp}"