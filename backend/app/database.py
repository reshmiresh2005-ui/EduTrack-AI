
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker

BASE_DIR = Path(__file__).resolve().parents[1]

load_dotenv(BASE_DIR / ".env")

database_url = URL.create(
    drivername="mysql+pymysql",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT", "4000")),
    database=os.getenv("DB_NAME", "edutrack_ai")
)

# Load TiDB SSL certificate
ssl_ca_path = os.getenv("DB_SSL_CA_PATH")
ssl_ca_content = os.getenv("DB_SSL_CA")

if ssl_ca_content:
    ssl_context = {
        "ssl": {
            "ca": ssl_ca_content
        }
    }
elif ssl_ca_path:
    ssl_context = {
        "ssl": {
            "ca": ssl_ca_path
        }
    }
else:
    ssl_context = {
        "ssl": {
            "ca": str(BASE_DIR / "certs" / "ca.pem")
        }
    }

engine = create_engine(
    database_url,
    connect_args=ssl_context,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()
