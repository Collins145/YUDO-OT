"""Seed the SQLite database with the demo property listings."""
import os
import sys

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import django  # noqa: E402

django.setup()

from properties.models import Property  # noqa: E402

IMG_BASE = "https://images.unsplash.com"

LISTINGS = [
    dict(
        name="Sunset Heights Apartment",
        location="Nairobi, Westlands",
        county="Nairobi City County",
        town="Nairobi",
        locality="Westlands",
        type="Apartment",
        room_type="3 Bedrooms",
        beds=3, baths=2, area=1200, price=85000,
        rating=4.8, reviews=24,
        img=f"{IMG_BASE}/photo-1612637968894-660373e23b03?w=600&h=400&fit=crop&auto=format",
        description="Bright three-bedroom apartment with a spacious living area in Westlands.",
        amenities=["Parking", "Balcony", "24-hour security"],
        available=True,
    ),
    dict(
        name="Skyline Towers Studio",
        location="Nairobi, Kilimani",
        county="Nairobi City County",
        town="Nairobi",
        locality="Kilimani",
        type="Studio",
        room_type="1 Bedroom",
        beds=1, baths=1, area=650, price=42000,
        rating=4.5, reviews=16,
        img=f"{IMG_BASE}/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop&auto=format",
        description="Compact studio apartment close to shops and public transport in Kilimani.",
        amenities=["Fitted kitchen", "Water supply", "Security"],
        available=True,
    ),
    dict(
        name="Garden View Bungalow",
        location="Nairobi, Karen",
        county="Nairobi City County",
        town="Nairobi",
        locality="Karen",
        type="House",
        room_type="4+ Bedrooms",
        beds=4, baths=3, area=2400, price=135000,
        rating=4.9, reviews=31,
        img=f"{IMG_BASE}/photo-1574362848149-11496d93a7c7?w=600&h=400&fit=crop&auto=format",
        description="Four-bedroom bungalow with a private garden in a quiet Karen neighborhood.",
        amenities=["Private garden", "Parking", "Staff quarters"],
        available=True,
    ),
    dict(
        name="City Center Loft",
        location="Nairobi, CBD",
        county="Nairobi City County",
        town="Nairobi",
        locality="CBD",
        type="Loft",
        room_type="2 Bedrooms",
        beds=2, baths=1, area=900, price=58000,
        rating=4.6, reviews=19,
        img=f"{IMG_BASE}/photo-1595330449916-e7c3e1962bd3?w=600&h=400&fit=crop&auto=format",
        description="Two-bedroom loft near Nairobi CBD offices, shops, and transit connections.",
        amenities=["Lift", "Backup power", "Controlled access"],
        available=False,
    ),
    dict(
        name="Blue Ridge Penthouse",
        location="Nairobi, Parklands",
        county="Nairobi City County",
        town="Nairobi",
        locality="Parklands",
        type="Penthouse",
        room_type="3 Bedrooms",
        beds=3, baths=2, area=1800, price=120000,
        rating=4.7, reviews=28,
        img=f"{IMG_BASE}/photo-1565953522043-baea26b83b7e?w=600&h=400&fit=crop&auto=format",
        description="Three-bedroom penthouse with generous interior space in Parklands.",
        amenities=["Balcony", "Parking", "Lift", "Security"],
        available=True,
    ),
    dict(
        name="Palm Court Serviced Apt",
        location="Nairobi, Lavington",
        county="Nairobi City County",
        town="Nairobi",
        locality="Lavington",
        type="Apartment",
        room_type="2 Bedrooms",
        beds=2, baths=2, area=1100, price=75000,
        rating=4.4, reviews=12,
        img=f"{IMG_BASE}/photo-1560448204-e02f11c3d0e2?w=600&h=400&fit=crop&auto=format",
        description="Serviced two-bedroom apartment in Lavington with shared resident facilities.",
        amenities=["Furnished", "Housekeeping", "Parking"],
        available=True,
    ),
    dict(
        name="Affordable Single Room",
        location="Nairobi, Eastleigh",
        county="Nairobi City County",
        town="Nairobi",
        locality="Eastleigh",
        type="Single Room",
        room_type="Single Room",
        beds=1, baths=1, area=120, price=2500,
        rating=4.2, reviews=8,
        img=f"{IMG_BASE}/photo-1595330449916-e7c3e1962bd3?w=600&h=400&fit=crop&auto=format",
        description="Affordable single room in Eastleigh with convenient access to local shops.",
        amenities=["Water supply", "Shared washroom", "Nearby public transport"],
        available=True,
    ),
    dict(
        name="Kisumu Bedsitter",
        location="Kisumu, Kondele",
        county="Kisumu County",
        town="Kisumu",
        locality="Kondele",
        type="Bedsitter",
        room_type="Bedsitter",
        beds=1, baths=1, area=220, price=5000,
        rating=4.3, reviews=11,
        img=f"{IMG_BASE}/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop&auto=format",
        description="Budget-friendly bedsitter in Kondele, suitable for one person or a student.",
        amenities=["Private washroom", "Water supply", "Nearby public transport"],
        available=True,
    ),
]

created = 0
for data in LISTINGS:
    _, was_created = Property.objects.get_or_create(
        name=data["name"],
        defaults={
            **data,
            "verification_status": Property.VerificationStatus.APPROVED,
        },
    )
    if was_created:
        created += 1

print(f"Seed complete: {created} new, {Property.objects.count()} total properties.")
