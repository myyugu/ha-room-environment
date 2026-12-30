FROM scratch
ARG TARGETARCH
ADD runtime/common.tar /
ADD runtime/${TARGETARCH}.tar /
WORKDIR /app
ENV PATH=/usr/local/bin PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONUTF8=1
COPY guards.py profiles.py controller.py presence.py sampling.py eco.py server.py index.html i18n.js ui.js style.css ./
CMD ["/usr/local/bin/python", "server.py"]
