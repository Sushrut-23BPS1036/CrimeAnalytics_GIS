"""
Optional SQLAlchemy + PostGIS schema.

The API ships by default reading pre-aggregated Parquet/GeoJSON produced by
etl.py, so it runs with zero database setup. If/when you want to scale to a
real Postgres+PostGIS backend (bigger datasets, live ingestion, ad-hoc spatial
queries), this schema + `load_to_postgres.py` gets you there without touching
the router/API contracts — the routers would just swap their pandas queries
for SQLAlchemy queries against these tables.
"""
from geoalchemy2 import Geometry
from sqlalchemy import Column, Date, Float, Integer, String
from sqlalchemy.orm import declarative_base

Base = declarative_base()


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True)
    ps_name = Column(String, index=True)
    district = Column(String, index=True)
    year = Column(Integer, index=True)
    month = Column(Integer, index=True)
    date_off = Column(Date, nullable=True)
    head = Column(String, index=True)
    sub_head = Column(String, index=True)
    known_unknown = Column(String)
    public_private = Column(String)
    victim_age = Column(Integer, nullable=True)
    victim_sex = Column(String)
    stage = Column(String)
    ward_no = Column(Integer, index=True, nullable=True)
    zone_name = Column(String, index=True, nullable=True)
    geom = Column(Geometry(geometry_type="POINT", srid=4326))


class Ward(Base):
    __tablename__ = "wards"

    ward_no = Column(Integer, primary_key=True)
    zone_no = Column(String)
    zone_name = Column(String, index=True)
    geom = Column(Geometry(geometry_type="MULTIPOLYGON", srid=4326))


class Zone(Base):
    __tablename__ = "zones"

    zone_no = Column(String, primary_key=True)
    zone_name = Column(String)
    geom = Column(Geometry(geometry_type="MULTIPOLYGON", srid=4326))
