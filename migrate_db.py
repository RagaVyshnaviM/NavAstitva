import sqlite3
import os

db_paths = ["navastitva.db", "backend/navastitva.db", "test_navastitva.db", "backend/test_navastitva.db"]

for db_path in db_paths:
    if not os.path.exists(db_path):
        continue
    print(f"Migrating {db_path}...")
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    columns_to_add = [
        ("ratings", "reliability_rating", "INTEGER DEFAULT 5"),
        ("ratings", "professionalism_rating", "INTEGER DEFAULT 5"),
        ("ratings", "category_scores_json", "TEXT DEFAULT '{}'"),
        ("ratings", "is_flagged", "BOOLEAN DEFAULT 0"),
        ("ratings", "flag_reason", "TEXT"),
        
        ("disputes", "category", "VARCHAR(50) DEFAULT 'OTHER'"),
        ("disputes", "evidence_timeline_json", "TEXT DEFAULT '[]'"),
        ("disputes", "timeline_status", "VARCHAR(30) DEFAULT 'OPEN'"),
        ("disputes", "admin_decision", "VARCHAR(50)"),
        ("disputes", "assigned_admin_id", "VARCHAR(36)"),
        ("disputes", "refund_amount", "FLOAT DEFAULT 0.0"),
        ("disputes", "split_ratio", "FLOAT DEFAULT 0.0"),
        ("disputes", "trust_penalty_target", "VARCHAR(50)"),
        
        ("work_history", "verified_by_employer_id", "VARCHAR(36)"),
        ("work_history", "verified_at", "DATETIME"),
        ("work_history", "verification_notes", "TEXT"),

        ("users", "account_status", "VARCHAR(30) DEFAULT 'ACTIVE'"),
        ("users", "deletion_requested_at", "DATETIME"),
        ("users", "failed_login_attempts", "INTEGER DEFAULT 0"),
        ("users", "lockout_until", "DATETIME"),

        ("worker_profiles", "preferred_locations_json", "TEXT DEFAULT '[]'"),
        ("worker_profiles", "max_travel_distance_km", "INTEGER DEFAULT 25"),
        ("worker_profiles", "preferred_job_types_json", "TEXT DEFAULT '[]'"),
        ("worker_profiles", "last_availability_update", "DATETIME"),
        ("worker_profiles", "last_30d_availability_reminder_at", "DATETIME"),
        ("worker_profiles", "aadhaar_encrypted", "TEXT"),
        ("worker_profiles", "bank_details_encrypted", "TEXT"),
        ("worker_profiles", "private_phone_encrypted", "TEXT"),
    ]

    for table, col, col_type in columns_to_add:
        try:
            cur.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_type};")
            print(f"Added {col} to {table}")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower():
                print(f"Column {col} already exists in {table}")
            else:
                print(f"Notice on {table}.{col}: {e}")

    conn.commit()
    conn.close()
    print(f"Finished migrating {db_path}")

print("Migration completed successfully.")
