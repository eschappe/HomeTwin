FROM python:3.12-alpine

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 TWIN_DATA=/data PORT=8099
COPY app /app
# The server starts as root only to take ownership of /data, then switches to an unprivileged user.
RUN chmod -R a+rX /app
VOLUME /data
EXPOSE 8099
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8099/healthz', timeout=3).read()"]
CMD ["python", "/app/server.py"]
