from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("notifications", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="Notification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("kind", models.CharField(choices=[("payment", "Payment"), ("booking", "Booking"), ("maintenance", "Maintenance"), ("tenant", "Tenant"), ("lease", "Lease"), ("system", "System")], default="system", max_length=20)),
                ("text", models.TextField()),
                ("channels", models.CharField(choices=[("in_app", "In app"), ("in_app+email", "In app + email"), ("email", "Email"), ("sms", "SMS")], default="in_app", max_length=20)),
                ("unread", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("recipient", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="notifications", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
    ]
