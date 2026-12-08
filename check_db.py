import sqlite3
conn = sqlite3.connect('navastitva.db')
cursor = conn.cursor()

def get_columns(table):
    cursor.execute(f"PRAGMA table_info({table})")
    return [row[1] for row in cursor.fetchall()]

tables = [r[0] for r in cursor.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
print("Tables:", tables)
print("Rating cols:", get_columns('ratings'))
print("Dispute cols:", get_columns('disputes'))
print("WorkHistory cols:", get_columns('work_history'))
conn.close()
