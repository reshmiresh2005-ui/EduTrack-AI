
import os
import tempfile
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker

# Backend directory
BASE_DIR = Path(__file__).resolve().parents[1]

# Load local environment variables
load_dotenv(BASE_DIR / ".env")

# Database configuration
database_url = URL.create(
    drivername="mysql+pymysql",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT", "4000")),
    database=os.getenv("DB_NAME", "edutrack_ai")
)

# Load TiDB SSL certificate
ssl_ca_content = os.getenv("DB_SSL_CA")
ssl_ca_path = os.getenv("DB_SSL_CA_PATH")

if ssl_ca_content:
    # Convert escaped newlines into actual newlines
    ssl_ca_content = ssl_ca_content.replace("\\n", "\n")

    # Save certificate content into a temporary PEM file
    ca_file = Path(tempfile.gettempdir()) / "edutrack_tidb_ca.pem"
    ca_file.write_text(ssl_ca_content, encoding="utf-8")

    ca_path = str(ca_file)

elif ssl_ca_path:
    ca_path = ssl_ca_path

else:
    ca_path = str(BASE_DIR / "certs" / "ca.pem")

# Check whether the SSL certificate exists
if not Path(ca_path).is_file():
    raise FileNotFoundError(
        f"TiDB SSL certificate not found: {ca_path}"
    )

# Create SQLAlchemy database engine
engine = create_engine(
    database_url,
    connect_args={
        "ssl": {
            "ca": ca_path
        },
        "connect_timeout": 15
    },
    pool_pre_ping=True,
    pool_recycle=1800
)

# Database session
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base model
Base = declarative_base()
