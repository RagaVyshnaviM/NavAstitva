import sys
import os
from sqlalchemy.orm import Session
from backend.app.database.session import SessionLocal
from backend.app.models.models import User, WorkerProfile, Skill, WorkerSkill
from backend.app.auth.security import get_password_hash
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.utils.constants import UserRole, VerificationStatus, WorkerAvailabilityStatus

def seed_additional_workers():
    db: Session = SessionLocal()
    try:
        password_hash = get_password_hash("Demo@123")

        skills_map = {s.name: s for s in db.query(Skill).all()}

        additional_workers_data = [
            ("9876543220", "suresh@navastitva.demo", "Suresh Patel", "Electrician", "Sangareddy", "Kandi", 8, 850.0,
             "Certified High-Voltage & Rooftop Solar Technician. Mastered residential conduit wiring, MCB distribution, and solar PV inverter commissioning across 30+ mandals.",
             ["Electrician", "Electrical wiring", "Solar Technician", "Electrical repair"]),
            
            ("9876543221", "lakshmi@navastitva.demo", "Lakshmi Devi", "Handloom Weaver", "Yadadri Bhuvanagiri", "Pochampally", 12, 700.0,
             "Master Weaver specializing in traditional shuttle loom silk and organic cotton weaving. Award-winning artisan endorsed by Gram Panchayat co-operatives.",
             ["Handloom Weaver", "Furniture repair"]),
            
            ("9876543222", "venkata@navastitva.demo", "Venkata Swamy", "Plumber", "Medak", "Manoor", 6, 720.0,
             "Expert agricultural drip irrigation CPVC pipe fitter and sanitary P-trap installer. 100+ farm irrigation lines completed on time with zero leakage.",
             ["Plumber", "Pipe installation", "Pipe repair"]),

            ("9876543223", "mahesh@navastitva.demo", "Mahesh Goud", "Masonry", "Medak", "Shivampet", 9, 800.0,
             "Master Mason specializing in bricklaying, RCC foundation casting, plastering, and community hall construction across Medak district.",
             ["Masonry", "Maintenance"]),

            ("9876543224", "anji@navastitva.demo", "Anji Reddy", "Organic Farmer", "Medak", "Toopran", 10, 680.0,
             "Certified Organic Agriculture Specialist. Expert in drip irrigation routing, natural soil bio-conditioning, and greenhouse shed installation.",
             ["Organic Farmer", "Maintenance"])
        ]

        added_count = 0
        for phone, email, name, trade, dist, vill, exp, wage, bio, sks in additional_workers_data:
            existing_user = db.query(User).filter(User.phone == phone).first()
            if not existing_user:
                w_u = User(
                    email=email,
                    phone=phone,
                    hashed_password=password_hash,
                    role=UserRole.WORKER.value,
                    preferred_language="en",
                    is_active=True,
                    is_verified=True
                )
                db.add(w_u)
                db.flush()

                w_p = WorkerProfile(
                    user_id=w_u.id,
                    full_name=name,
                    bio=bio,
                    village=vill,
                    district=dist,
                    state="Telangana",
                    pincode="502313",
                    preferred_work_location=f"{dist}, Medak, Sangareddy",
                    experience_years=exp,
                    daily_wage_expected=wage,
                    primary_trade=trade,
                    id_proof_type="Aadhaar Simulation",
                    id_proof_number_masked=f"XXXX-XXXX-{phone[-4:]}",
                    id_proof_status=VerificationStatus.VERIFIED.value,
                    availability_status=WorkerAvailabilityStatus.AVAILABLE.value,
                    languages="Telugu, Hindi, English",
                    previous_work_summary=f"Delivered {exp}+ years of quality {trade} craftsmanship in {dist} district.",
                    profile_completion_percentage=95
                )
                db.add(w_p)
                db.flush()

                for sk_n in sks:
                    if sk_n in skills_map:
                        ws = WorkerSkill(
                            worker_id=w_p.id,
                            skill_id=skills_map[sk_n].id,
                            proficiency_level="EXPERT" if exp >= 8 else "INTERMEDIATE",
                            years_experience=exp,
                            verified_status=VerificationStatus.VERIFIED.value
                        )
                        db.add(ws)

                db.commit()
                compute_trust_score(db, w_p.id)
                added_count += 1
                print(f"Added worker: {name} ({trade})")

        print(f"Successfully seeded {added_count} new worker profiles into NAVASTITVA database.")
    except Exception as e:
        db.rollback()
        print(f"Error seeding workers: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_additional_workers()
