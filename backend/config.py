import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings

# Resolve the absolute path of the App_Server/.env file to ensure it loads correctly
# regardless of from where the python process is run.
APP_SERVER_DIR = os.path.dirname(os.path.abspath(__file__))
env_file_path = os.path.join(APP_SERVER_DIR, ".env")

load_dotenv(env_file_path)

class Settings(BaseSettings):
    # MySQL Database connection URL
    MYSQL_URL: str = os.getenv(
        "MYSQL_URL",
        "mysql+pymysql://gateway01.ap-southeast-1.prod.aws.tidbcloud.com"
    )
    
    # Secret value stored in the HttpOnly session cookie (keep this private!)
    SESSION_SECRET: str = os.getenv("SESSION_SECRET", "portfolio-admin-session-secret-2024")

    # Admin password (loaded from environment)
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")

    # Admin email (loaded from environment)
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "")

    # Uvicorn Port (Default to 8000 for proxy alignment with frontend)
    PORT: int = int(os.getenv("PORT", 8000))

    # Gemini API Key (loaded from environment)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    # Environment mode (production / development)
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    # Allowed CORS Origins (comma-separated string)
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:3001,http://127.0.0.1:3001,https://shubham-jani.vercel.app,https://developer-portfolio-delta-amber.vercel.app"
    )

    # Resend HTTPS Email API configuration for Admin OTP emails
    RESEND_API_KEY: str = os.getenv("RESEND_API_KEY", "")
    FROM_EMAIL: str = os.getenv("FROM_EMAIL", "onboarding@resend.dev") or "onboarding@resend.dev"

    # Optional Redis URL for temporary OTP storage
    REDIS_URL: str = os.getenv("REDIS_URL", "")

    class Config:
        env_file = env_file_path
        extra = "ignore"


settings = Settings()
