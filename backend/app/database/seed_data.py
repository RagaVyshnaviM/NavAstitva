import os
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from backend.app.database.session import SessionLocal, engine
from backend.app.database.base import Base
from backend.app.models.models import (
    User, WorkerProfile, EmployerProfile, Skill, WorkerSkill,
    Assessment, AssessmentQuestion, AssessmentAnswer,
    Evidence, PeerReference, WorkHistory, Job, Agreement,
    Payment, Rating, TrustScore
)
from backend.app.auth.security import get_password_hash
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.utils.constants import (
    UserRole, VerificationStatus, EvidenceType, JobStatus,
    AgreementStatus, PaymentStatus, PaymentType, PeerReferenceStatus,
    WorkerAvailabilityStatus
)

def seed_database(db: Session = None):
    if db is None:
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()

    try:
        # Ensure ratings exist for Ramesh Kumar in existing DB
        rk_user = db.query(User).filter(User.phone == "9876543210").first()
        if rk_user:
            existing_rk_ratings = db.query(Rating).filter(Rating.ratee_id == rk_user.id).count()
            if existing_rk_ratings == 0:
                emp_u = db.query(User).filter(User.phone == "9876543211").first()
                jobs_all = db.query(Job).all()
                if emp_u and len(jobs_all) >= 2:
                    r1 = Rating(
                        job_id=jobs_all[0].id, rater_id=emp_u.id, ratee_id=rk_user.id, rater_role="EMPLOYER",
                        score=5.0, quality_rating=5.0, punctuality_rating=5.0, communication_rating=5.0, professionalism_rating=5.0,
                        review_text="Exceptional craftsmanship during Gram Panchayat community hall wooden truss work.", is_flagged=False
                    )
                    r2 = Rating(
                        job_id=jobs_all[1].id, rater_id=emp_u.id, ratee_id=rk_user.id, rater_role="EMPLOYER",
                        score=4.9, quality_rating=5.0, punctuality_rating=4.8, communication_rating=5.0, professionalism_rating=4.8,
                        review_text="Highly skilled craftsman and solar installer. Completed microgrid setup efficiently.", is_flagged=False
                    )
                    db.add_all([r1, r2])
                    db.commit()
                    print("Populated missing ratings for Ramesh Kumar in existing DB.")

        # Check if already fully seeded
        if db.query(User).filter(User.phone == "9876543224").first():
            print("Database already fully seeded with all worker profiles.")
            return

        print("Seeding NAVASTITVA database with realistic rural development data...")

        # 1. Skills
        skill_catalog = [
            ("Carpenter", "CARP", "Woodworking", "Woodworking, framing, roofing, and modular cabinetry."),
            ("Furniture repair", "FURN_REP", "Woodworking", "Restoring, varnishing, and structural repair of wooden items."),
            ("Wood cutting", "WOOD_CUT", "Woodworking", "Precision joinery, lumber sawing, and edge detailing."),
            ("Electrician", "ELEC", "Electrical", "Residential and commercial wiring, MCB installation, earthing."),
            ("Electrical wiring", "ELEC_WIRE", "Electrical", "Conduit piping, copper line drawing, inverter circuit wiring."),
            ("Electrical repair", "ELEC_REP", "Electrical", "Fault diagnosis, motor rewinding, switchgear servicing."),
            ("Plumber", "PLUMB", "Plumbing", "Sanitary piping, water line routing, drainage systems."),
            ("Pipe installation", "PIPE_INST", "Plumbing", "CPVC/GI pipe fitting, pressure testing, tap installation."),
            ("Pipe repair", "PIPE_REP", "Plumbing", "Leak detection, valve replacement, blockage clearing."),
            ("Maintenance", "MAINT", "General Maintenance", "General fixture upkeep, seasonal property maintenance."),
            ("Masonry", "MASON", "Construction", "Bricklaying, plastering, stone foundation construction."),
            ("Solar Technician", "SOLAR", "Renewable Energy", "Solar PV panel mounting, DC wiring, inverter commissioning."),
            ("Organic Farmer", "AGRI_ORG", "Agriculture", "Natural soil conditioning, drip irrigation, bio-pest control."),
            ("Handloom Weaver", "HANDLOOM", "Handicrafts", "Traditional shuttle loom weaving, natural cotton/silk processing.")
        ]

        skills_map = {}
        for name, code, cat, desc in skill_catalog:
            existing_skill = db.query(Skill).filter(Skill.code == code).first()
            if existing_skill:
                skills_map[name] = existing_skill
            else:
                skill = Skill(name=name, code=code, category=cat, description=desc)
                db.add(skill)
                db.flush()
                skills_map[name] = skill

        # 2. Assessments & Multilingual Questions
        # Electrician Assessment
        elec_assessment = Assessment(
            skill_id=skills_map["Electrician"].id,
            title="Electrician Trade Assessment",
            description="Evaluates core electrical safety, earthing standards, circuit wiring, and troubleshooting.",
            total_questions=3,
            passing_score=60.0,
            time_limit_minutes=15
        )
        db.add(elec_assessment)
        db.flush()

        # Questions in EN, HI, TE
        questions_data = [
            # English
            (elec_assessment.id, "Electrician", "en", "MEDIUM",
             "What is the primary function of an earth wire in domestic electrical installations?",
             "To increase the voltage supply to appliances",
             "To provide a low-resistance path to direct leakage current safely into the ground",
             "To reduce electrical energy consumption",
             "To replace the neutral return path permanently",
             "B",
             ["earth wire", "leakage current", "grounding", "safety", "low resistance"],
             "Earthing protects human life from fatal electrical shocks during insulation failures."),
            
            (elec_assessment.id, "Electrician", "en", "EASY",
             "Which instrument is used to measure insulation resistance in high-voltage lines?",
             "Megger / Insulation Tester",
             "Thermometer",
             "Hydrometer",
             "Barometer",
             "A",
             ["megger", "insulation resistance", "testing"],
             "A Megger generates test voltages to measure megohms of insulation resistance."),

            # Hindi
            (elec_assessment.id, "Electrician", "hi", "MEDIUM",
             "घरेलू बिजली वायरिंग में अर्थिंग (Earth Wire) का मुख्य उद्देश्य क्या है?",
             "उपकरणों को अधिक वोल्टेज देना",
             "लीकेज करंट को सुरक्षित रूप से जमीन में प्रवाहित कर झटके से बचाना",
             "बिजली बिल कम करना",
             "न्यूट्रल तार को हमेशा के लिए बदलना",
             "B",
             ["अर्थिंग", "सुरक्षा", "लीकेज", "जमीन"],
             "अर्थिंग बिजली के करंट लीकेज से मानव जीवन और उपकरणों की सुरक्षा करती है।"),

            # Telugu
            (elec_assessment.id, "Electrician", "te", "MEDIUM",
             "ఇళ్లలో ఎలక్ట్రికల్ వైరింగ్‌లో ఎర్తింగ్ (Earth Wire) యొక్క ముఖ్య ఉద్దేశ్యం ఏమిటి?",
             "వోల్టేజ్‌ని పెంచడం కోసం",
             "లీకేజ్ కరెంట్‌ను సురక్షితంగా భూమిలోకి పంపి షాక్ నుండి కాపాడటానికి",
             "కరెంట్ బిల్లు తగ్గించడం కోసం",
             "న్యూట్రల్ వైర్‌ను తొలగించడానికి",
             "B",
             ["ఎర్తింగ్", "రక్షణ", "షాక్", "భూమి"],
             "ఎర్తింగ్ ద్వారా లీకేజ్ కరెంట్ సురక్షితంగా భూమిలోకి వెళ్లి ప్రాణరక్షణ కల్పిస్తుంది."),
        ]

        # Carpenter Assessment
        carp_assessment = Assessment(
            skill_id=skills_map["Carpenter"].id,
            title="Carpentry & Joinery Trade Assessment",
            description="Evaluates timber selection, mortise & tenon joinery, seasoning, and safety.",
            total_questions=2,
            passing_score=60.0
        )
        db.add(carp_assessment)
        db.flush()

        questions_data.extend([
            (carp_assessment.id, "Carpenter", "en", "MEDIUM",
             "Which joint provides the highest tensile strength when joining two perpendicular wooden members?",
             "Simple Butt Joint",
             "Mortise and Tenon Joint",
             "Lap Joint with glue only",
             "Edge Miter without spline",
             "B",
             ["mortise and tenon", "joint", "woodworking", "strength"],
             "Mortise and tenon joints interlock with large glue surface area for maximum structural strength."),
            
            (carp_assessment.id, "Carpenter", "hi", "MEDIUM",
             "दो लकड़ियों को 90 डिग्री के कोण पर सबसे मजबूत तरीके से जोड़ने के लिए कौन सा जोड़ (Joint) सबसे अच्छा है?",
             "साधारण बट जोड़ (Butt Joint)",
             "मोर्टिस और टेनन जोड़ (Mortise & Tenon)",
             "सिर्फ कील से जोड़ना",
             "कागज का जोड़",
             "B",
             ["मोर्टिस और टेनन", "जोड़", "मजबूती"],
             "मोर्टिस और टेनन जोड़ सबसे मजबूत और टिकाऊ लकड़ी का जोड़ होता है।"),

            (carp_assessment.id, "Carpenter", "te", "MEDIUM",
             "రెండు చెక్క ముక్కలను 90 డిగ్రీల కోణంలో దృఢంగా కలపడానికి అత్యుత్తమ జాయింట్ ఏది?",
             "సాధారణ బట్ జాయింట్",
             "మోర్టైస్ మరియు టెనాన్ జాయింట్ (Mortise & Tenon)",
             "కేవలం గ్లూ పూయడం",
             "మేకు మాత్రమే కొట్టడం",
             "B",
             ["మోర్టైస్", "టెనాన్", "దృఢమైన జాయింట్"],
             "మోర్టైస్ మరియు టెనాన్ జాయింట్ కలప పనిలో అత్యంత పటిష్టమైనది.")
        ])

        # Plumber Assessment
        plumb_assessment = Assessment(
            skill_id=skills_map["Plumber"].id,
            title="Plumbing & Sanitary Trade Assessment",
            description="Evaluates CPVC pressure routing, pipe slopes, trap installation, and leak prevention.",
            total_questions=1,
            passing_score=60.0
        )
        db.add(plumb_assessment)
        db.flush()

        questions_data.append(
            (plumb_assessment.id, "Plumber", "en", "MEDIUM",
             "Why is a P-trap installed beneath sinks and sanitary fixtures?",
             "To increase water pressure inside pipes",
             "To maintain a water seal preventing sewer gases from entering living spaces",
             "To cool down the hot water line",
             "To speed up drainage exit velocity",
             "B",
             ["water seal", "p-trap", "sewer gases", "sanitary trap"],
             "The water trap barrier blocks foul gases and harmful sewer odors.")
        )

        for a_id, sk, lang, diff, q_text, op_a, op_b, op_c, op_d, corr, exp_c, expl in questions_data:
            q = AssessmentQuestion(
                assessment_id=a_id,
                skill=sk,
                language=lang,
                difficulty=diff,
                question_text=q_text,
                option_a=op_a,
                option_b=op_b,
                option_c=op_c,
                option_d=op_d,
                correct_option=corr,
                expected_concepts=exp_c,
                explanation=expl
            )
            db.add(q)

        # 3. Demo Users
        password_hash = get_password_hash("Demo@123")

        # Worker Demo User
        worker_user = User(
            email="worker@navastitva.demo",
            phone="9876543210",
            hashed_password=password_hash,
            role=UserRole.WORKER.value,
            preferred_language="en",
            is_active=True,
            is_verified=True
        )
        db.add(worker_user)
        db.flush()

        worker_profile = WorkerProfile(
            user_id=worker_user.id,
            full_name="Ramesh Kumar",
            bio="Master Craftsman specializing in wood framing, custom modular cabinetry, and solar PV roof installations. 7+ years of experience delivering quality village infrastructure.",
            village="Narsapur",
            district="Medak",
            state="Telangana",
            pincode="502313",
            preferred_work_location="Medak, Sangareddy, Hyderabad Outskirts",
            experience_years=7,
            daily_wage_expected=750.0,
            primary_trade="Carpenter",
            id_proof_type="Aadhaar Simulation",
            id_proof_number_masked="XXXX-XXXX-8921",
            id_proof_status=VerificationStatus.VERIFIED.value,
            availability_status=WorkerAvailabilityStatus.AVAILABLE.value,
            languages="Telugu, Hindi, English",
            previous_work_summary="Built panchayat timber beams, installed 5kW rooftop solar in Medak district, crafted custom teak furniture.",
            profile_completion_percentage=95
        )
        db.add(worker_profile)
        db.flush()

        # Add Worker Skills
        for sk_name in ["Carpenter", "Furniture repair", "Solar Technician", "Wood cutting"]:
            ws = WorkerSkill(
                worker_id=worker_profile.id,
                skill_id=skills_map[sk_name].id,
                proficiency_level="EXPERT" if "Carpenter" in sk_name else "INTERMEDIATE",
                years_experience=6 if "Carpenter" in sk_name else 3,
                verified_status=VerificationStatus.VERIFIED.value
            )
            db.add(ws)

        # Worker's Completed Assessment Answer
        ans = AssessmentAnswer(
            worker_id=worker_profile.id,
            assessment_id=carp_assessment.id,
            score=90.0,
            confidence=0.95,
            passed=True,
            language="en",
            answers_json={"submissions": [{"question_id": "1", "is_correct": True}], "correct_count": 2, "total": 2},
            feedback_notes="AI-assisted assessment verified master proficiency in mortise and tenon joinery and timber seasoning."
        )
        db.add(ans)

        # Worker's Verified Evidence
        ev1 = Evidence(
            worker_id=worker_profile.id,
            skill_id=skills_map["Carpenter"].id,
            type=EvidenceType.CERTIFICATE.value,
            title="National Skill Development (NSDC) Carpentry Certificate",
            description="Govt recognized vocational certification in advanced wood construction and joinery.",
            file_path="uploads/evidence/nsdc_cert_sample.pdf",
            file_url="/uploads/evidence/nsdc_cert_sample.pdf",
            file_type="application/pdf",
            file_size_bytes=1048576,
            file_hash="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            status=VerificationStatus.VERIFIED.value,
            reviewer="State Vocational Inspector",
            review_comment="Official NSDC certificate verified against regional database registry."
        )
        db.add(ev1)

        ev2 = Evidence(
            worker_id=worker_profile.id,
            skill_id=skills_map["Carpenter"].id,
            type=EvidenceType.WORK_PHOTO.value,
            title="Handcrafted Teakwood Doors & Window Frames",
            description="High precision timber joinery delivered for Gram Panchayat Community Hall.",
            file_path="uploads/portfolio/wood_project_sample.jpg",
            file_url="/uploads/portfolio/wood_project_sample.jpg",
            file_type="image/jpeg",
            file_size_bytes=524288,
            file_hash="9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
            status=VerificationStatus.VERIFIED.value,
            reviewer="NavAstitva Field Coordinator",
            review_comment="Field visit confirmed high craftsmanship standards and structural soundness."
        )
        db.add(ev2)

        # Peer References
        pref = PeerReference(
            worker_id=worker_profile.id,
            referee_name="K. Satyanarayana",
            referee_phone="9848022334",
            referee_relation="Gram Sarpanch",
            referee_village="Narsapur",
            skill_endorsed="Master Carpentry & Village Construction",
            rating=5,
            comment="Ramesh is the most reliable craftsman in our mandal. Outstanding integrity and on-time completion.",
            status=PeerReferenceStatus.VERIFIED.value,
            is_verified=True
        )
        db.add(pref)

        # Work History
        wh1 = WorkHistory(
            worker_id=worker_profile.id,
            project_title="Gram Panchayat Community Hall Wooden Truss Work",
            employer_name="Telangana Rural Infrastructure Board",
            employer_contact="9848011223",
            skill_used="Carpenter",
            location="Narsapur, Medak",
            duration="14 days",
            payment_received=10500.0,
            rating_score=5.0,
            completion_date=datetime.utcnow() - timedelta(days=45),
            verified=True,
            verification_source="Platform Escrow Verified"
        )
        wh2 = WorkHistory(
            worker_id=worker_profile.id,
            project_title="5kW Solar Rooftop Installation & Conduit Fitting",
            employer_name="Haritha Solar Agro Co-op",
            employer_contact="9440155667",
            skill_used="Solar Technician",
            location="Sangareddy",
            duration="5 days",
            payment_received=4500.0,
            rating_score=4.9,
            completion_date=datetime.utcnow() - timedelta(days=20),
            verified=True,
            verification_source="Platform Escrow Verified"
        )
        db.add(wh1)
        db.add(wh2)

        # 3b. Additional Diverse Worker Profiles for Comprehensive Matching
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
             ["Organic Farmer", "Maintenance"]),

            ("9876543225", "kotesh@navastitva.demo", "Koteswara Rao", "Plumber", "Sangareddy", "Patancheru", 7, 750.0,
             "Senior Commercial & Agricultural Plumber. Specialist in CPVC pressure mains, rainwater harvesting, and drainage trap assemblies.",
             ["Plumber", "Pipe installation", "Pipe repair"]),

            ("9876543226", "shiva@navastitva.demo", "Shiva Kumar", "Electrician", "Medak", "Ramayanpet", 5, 780.0,
             "Licensed Industrial & Rural Electrician. Experienced in 3-phase agricultural pump panel wiring, transformer grounding, and fault isolation.",
             ["Electrician", "Electrical wiring", "Electrical repair"]),

            ("9876543227", "prakash@navastitva.demo", "Prakash Chary", "Solar Technician", "Siddipet", "Gajwel", 6, 900.0,
             "Certified Rooftop Solar PV & Microgrid Commissioning Engineer. Installed 40+ solar pump microgrids in Siddipet and Medak clusters.",
             ["Solar Technician", "Electrician", "Electrical wiring"]),

            ("9876543228", "baburao@navastitva.demo", "Babu Rao", "Masonry", "Medak", "Chegunta", 11, 820.0,
             "Veteran Mason & Structural Concreter. Built panchayat schools, water storage reservoirs, and durable brick foundations.",
             ["Masonry", "Maintenance"])
        ]

        for phone, email, name, trade, dist, vill, exp, wage, bio, sks in additional_workers_data:
            if not db.query(User).filter(User.phone == phone).first():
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

                # Add Verified Evidence
                ev_cert = Evidence(
                    worker_id=w_p.id,
                    type=EvidenceType.CERTIFICATE.value,
                    title=f"National Skill Certification — {trade}",
                    description=f"State recognized vocational qualification in {trade}.",
                    file_path=f"uploads/evidence/{trade.lower()}_cert.pdf",
                    file_url=f"/uploads/evidence/{trade.lower()}_cert.pdf",
                    file_type="application/pdf",
                    file_size_bytes=1048576,
                    file_hash=f"hash_cert_{w_p.id[:8]}",
                    status=VerificationStatus.VERIFIED.value,
                    reviewer="State Skill Development Inspector"
                )
                ev_photo = Evidence(
                    worker_id=w_p.id,
                    type=EvidenceType.WORK_PHOTO.value,
                    title=f"Completed {trade} Rural Infrastructure Project",
                    description=f"Field photo of high quality {trade} work at {dist} village site.",
                    file_path=f"uploads/portfolio/{trade.lower()}_site.jpg",
                    file_url=f"/uploads/portfolio/{trade.lower()}_site.jpg",
                    file_type="image/jpeg",
                    file_size_bytes=524288,
                    file_hash=f"hash_photo_{w_p.id[:8]}",
                    status=VerificationStatus.VERIFIED.value,
                    reviewer="NavAstitva Field Coordinator"
                )
                db.add_all([ev_cert, ev_photo])

                # Add Verified Work History
                wh_item = WorkHistory(
                    worker_id=w_p.id,
                    project_title=f"{dist} Mandal {trade} Infrastructure Work",
                    employer_name="Telangana Rural Infrastructure Dept",
                    skill_used=trade,
                    location=f"{vill}, {dist}",
                    duration="8 days",
                    payment_received=float(wage * 8),
                    rating_score=4.8,
                    verified=True,
                    verification_source="Platform Escrow Verified"
                )
                db.add(wh_item)

                # Add Peer Reference
                pref_item = PeerReference(
                    worker_id=w_p.id,
                    referee_name="K. Ramachandra",
                    referee_phone="9848099887",
                    referee_relation="Gram Panchayat Sarpanch",
                    referee_village=vill,
                    skill_endorsed=trade,
                    rating=5,
                    comment=f"Highly skilled {trade} in our mandal. Outstanding reliability and quality work.",
                    status=PeerReferenceStatus.VERIFIED.value,
                    is_verified=True
                )
                db.add(pref_item)
                db.flush()

                compute_trust_score(db, w_p.id)

        # 4. Employer Demo User
        employer_user = User(
            email="employer@navastitva.demo",
            phone="9876543211",
            hashed_password=password_hash,
            role=UserRole.EMPLOYER.value,
            preferred_language="en",
            is_active=True,
            is_verified=True
        )
        db.add(employer_user)
        db.flush()

        employer_profile = EmployerProfile(
            user_id=employer_user.id,
            organization_name="GreenAgri Rural Agro Cooperative",
            contact_person="Venkatesh Rao",
            business_type="Agri-Infrastructure & Solar Contractor",
            address="Plot 12, Agro Industrial Estate",
            district="Medak",
            state="Telangana",
            pincode="502313",
            is_verified=True
        )
        db.add(employer_profile)
        db.flush()

        # 5. Admin Demo User
        admin_user = User(
            email="admin@navastitva.demo",
            phone="9876543212",
            hashed_password=password_hash,
            role=UserRole.ADMIN.value,
            preferred_language="en",
            is_active=True,
            is_verified=True
        )
        db.add(admin_user)

        # 6. Realistic Jobs
        job1 = Job(
            employer_id=employer_profile.id,
            title="Custom Timber Roofing & Partition Joinery for Cold Storage",
            description="Need experienced carpenters for structural wood frame partitions and roof truss insulation at new organic grain storage facility.",
            trade_category="Carpenter",
            required_skills=["Carpenter", "Wood cutting", "Furniture repair"],
            location_village="Narsapur",
            location_district="Medak",
            location_state="Telangana",
            wage_amount=800.0,
            wage_type="DAILY",
            vacancies=2,
            duration_days=10,
            start_date=datetime.utcnow() + timedelta(days=3),
            status=JobStatus.OPEN.value,
            escrow_funded=True,
            escrow_amount=8000.0
        )
        job2 = Job(
            employer_id=employer_profile.id,
            title="Solar Microgrid DC Wiring & Inverter Setup",
            description="Mounting 8kW solar panels, earthing installation, and cabling for agri-pumping solar microgrid.",
            trade_category="Solar Technician",
            required_skills=["Solar Technician", "Electrical wiring"],
            location_village="Manoor",
            location_district="Medak",
            location_state="Telangana",
            wage_amount=950.0,
            wage_type="DAILY",
            vacancies=1,
            duration_days=6,
            start_date=datetime.utcnow() + timedelta(days=5),
            status=JobStatus.OPEN.value,
            escrow_funded=True,
            escrow_amount=5700.0
        )
        job3 = Job(
            employer_id=employer_profile.id,
            title="Drip Irrigation CPVC Pipe Line Fitting & Pressure Testing",
            description="Installation of 2-inch main line CPVC pipes and lateral valves across 5-acre pomegranate orchard.",
            trade_category="Plumber",
            required_skills=["Plumber", "Pipe installation"],
            location_village="Zahirabad",
            location_district="Sangareddy",
            location_state="Telangana",
            wage_amount=700.0,
            wage_type="DAILY",
            vacancies=2,
            duration_days=4,
            start_date=datetime.utcnow() + timedelta(days=2),
            status=JobStatus.OPEN.value,
            escrow_funded=True,
            escrow_amount=2800.0
        )
        job4 = Job(
            employer_id=employer_profile.id,
            title="Boundary Wall Brick Masonry & Plastering Work",
            description="Laying 9-inch red brick walls and cement plastering for warehouse perimeter boundary.",
            trade_category="Masonry",
            required_skills=["Masonry", "Bricklaying"],
            location_village="Medak Town",
            location_district="Medak",
            location_state="Telangana",
            wage_amount=850.0,
            wage_type="DAILY",
            vacancies=2,
            duration_days=5,
            start_date=datetime.utcnow() + timedelta(days=4),
            status=JobStatus.OPEN.value,
            escrow_funded=True,
            escrow_amount=4250.0
        )
        db.add_all([job1, job2, job3, job4])
        db.flush()

        # 7. Sample Agreement & Escrow Deposit
        ag1 = Agreement(
            job_id=job1.id,
            worker_id=worker_profile.id,
            employer_id=employer_profile.id,
            agreed_wage=800.0,
            wage_type="DAILY",
            start_date=datetime.utcnow() + timedelta(days=3),
            expected_end_date=datetime.utcnow() + timedelta(days=13),
            terms_text="Agreement between GreenAgri Co-op and Ramesh Kumar for 10-day carpentry joinery. Wage of ₹800/day backed by Escrow. Working hours 9:00 AM to 5:30 PM with 1-hour lunch break.",
            terms_audio_url="/uploads/terms/agreement_audio_sample.mp3",
            worker_signed=True,
            employer_signed=True,
            worker_signed_at=datetime.utcnow() - timedelta(days=1),
            employer_signed_at=datetime.utcnow() - timedelta(days=1),
            status=AgreementStatus.ACTIVE.value
        )
        db.add(ag1)
        db.flush()

        pay1 = Payment(
            job_id=job1.id,
            agreement_id=ag1.id,
            employer_id=employer_profile.id,
            worker_id=worker_profile.id,
            amount=8000.0,
            payment_type=PaymentType.ESCROW_DEPOSIT.value,
            status=PaymentStatus.ESCROWED.value,
            transaction_ref="DEMO-ESCROW-8000-MDK",
            simulation_badge="[DEMO ESCROW SIMULATION - NO REAL MONEY MOVED]",
            payment_method="UPI / Simulated Escrow Vault"
        )
        db.add(pay1)

        # 8. Seed Verified Employer Ratings for Ramesh Kumar
        rat1 = Rating(
            job_id=job1.id,
            rater_id=employer_user.id,
            ratee_id=worker_user.id,
            rater_role="EMPLOYER",
            score=5.0,
            quality_rating=5.0,
            punctuality_rating=5.0,
            communication_rating=5.0,
            professionalism_rating=5.0,
            review_text="Exceptional craftsmanship during the Gram Panchayat community hall wooden truss work. Complete professionalism and zero defects.",
            is_flagged=False
        )
        rat2 = Rating(
            job_id=job2.id,
            rater_id=employer_user.id,
            ratee_id=worker_user.id,
            rater_role="EMPLOYER",
            score=4.9,
            quality_rating=5.0,
            punctuality_rating=4.8,
            communication_rating=5.0,
            professionalism_rating=4.8,
            review_text="Highly skilled carpenter and solar installer. Great communication throughout the 5kW microgrid setup.",
            is_flagged=False
        )
        db.add_all([rat1, rat2])

        db.commit()

        # Compute worker trust score with complete factor calculations
        compute_trust_score(db, worker_profile.id)
        print("Database successfully seeded with realistic demo data, skills, questions, and trust scores!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
