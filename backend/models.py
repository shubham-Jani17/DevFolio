from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, JSON, LargeBinary, func
from sqlalchemy.dialects import mysql
from database import Base


class Admin(Base):
    __tablename__ = "admin"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False)
    email = Column(String(100), unique=True, nullable=True)
    password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=func.now())


class HeroContent(Base):
    __tablename__ = "hero_content"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), default="Shubham Jani")
    title_line_1 = Column(String(150), default="software designer")
    title_line_2 = Column(String(150), default="& developer.")
    subtitle = Column(Text)
    cta_label = Column(String(100), default="See My Works →")
    cta_href = Column(String(255), default="#projects")
    resume_label = Column(String(100), default="")
    resume_url = Column(String(500), default="")
    portrait_src = Column(Text)
    portrait_alt = Column(String(255), default="")
    social_links = Column(JSON)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


class AboutContent(Base):
    __tablename__ = "about_content"
    id = Column(Integer, primary_key=True, index=True)
    heading = Column(String(150), default="About")
    education_heading = Column(String(150), default="Academic Progression")
    portrait_src = Column(Text)
    portrait_alt = Column(String(255), default="")
    bio_paragraphs = Column(JSON)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


class EducationRecord(Base):
    __tablename__ = "education_records"
    id = Column(String(100), primary_key=True, index=True)
    qualification = Column(String(200), nullable=False)
    institution = Column(String(200), nullable=False)
    start_date = Column(String(20), default="")
    end_date = Column(String(20), default="")
    is_current = Column(Boolean, default=False, nullable=False)
    duration = Column(String(100), default="")
    visible = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=func.now())


class Skill(Base):
    __tablename__ = "skills"
    id = Column(String(100), primary_key=True, index=True)
    category = Column(String(50), nullable=False)  # frontend, backend, tools, automations
    name = Column(String(100), nullable=False)
    logo_key = Column(String(100), default="")
    logo_src = Column(Text)
    visible = Column(Boolean, default=True, nullable=False)
    display_order = Column(Integer, default=0, nullable=False)


class CareerRecord(Base):
    __tablename__ = "career_records"
    id = Column(String(100), primary_key=True, index=True)
    job_title = Column(String(150), nullable=False)
    company_name = Column(String(150), nullable=False)
    work_mode = Column(String(100), default="")
    start_date = Column(String(20), default="")
    end_date = Column(String(20), default="")
    is_present = Column(Boolean, default=False, nullable=False)
    duration = Column(String(100), default="")
    description = Column(Text)
    tech_stack = Column(JSON)
    contributions = Column(JSON)
    visible = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=func.now())


class Project(Base):
    __tablename__ = "projects"
    id = Column(String(100), primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    subtitle = Column(String(255), default="")
    category = Column(String(100), default="")
    main_tech = Column(String(100), default="")
    description = Column(Text)
    cover_image = Column(Text)
    cover_alt = Column(String(255), default="")
    tech_stack = Column(JSON)
    features = Column(JSON)
    github_url = Column(String(500), default="")
    live_url = Column(String(500), default="")
    links = Column(JSON)
    visible = Column(Boolean, default=True, nullable=False)
    display_order = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=func.now())


class ContactSettings(Base):
    __tablename__ = "contact_settings"
    id = Column(Integer, primary_key=True, index=True)
    eyebrow = Column(String(150), default="Get in Touch")
    heading = Column(String(150), default="Say hey.")
    copy_paragraphs = Column(JSON)
    email = Column(String(150), default="")
    availability = Column(String(200), default="")
    location = Column(String(150), default="")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


class Message(Base):
    __tablename__ = "messages"
    id = Column(String(100), primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), nullable=False)
    subject = Column(String(255), nullable=False, default="")
    message = Column(Text, nullable=False)
    read = Column(Boolean, default=False, nullable=False)
    archived = Column(Boolean, default=False, nullable=False)
    submitted_at = Column(DateTime, default=func.now())


class PortfolioSettings(Base):
    __tablename__ = "portfolio_settings"
    id = Column(Integer, primary_key=True, index=True)
    general = Column(JSON)
    appearance = Column(JSON)
    admin_appearance = Column(JSON)
    layout = Column(JSON)
    animations = Column(JSON)
    seo = Column(JSON)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


class Analytics(Base):
    __tablename__ = "analytics"
    id = Column(Integer, primary_key=True, index=True)
    total_views = Column(Integer, default=0)
    unique_visitors = Column(Integer, default=0)
    visitor_ids = Column(JSON)
    last_view_at = Column(DateTime, default=func.now(), onupdate=func.now())


class MediaFile(Base):
    __tablename__ = "media_files"
    id = Column(String(120), primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    content_type = Column(String(100), nullable=False)
    data = Column(LargeBinary().with_variant(mysql.LONGBLOB(), "mysql"), nullable=False)
    created_at = Column(DateTime, default=func.now())
