# Isolated multi-language code execution sandbox image for CASTRA
# Contains C (gcc), C++ (g++), Python 3, Java (OpenJDK 17), and Node.js 22
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    python3 \
    openjdk-21-jdk-headless \
    nodejs \
    coreutils \
    && rm -rf /var/lib/apt/lists/*

# Create unprivileged sandbox user with no login shell
RUN groupadd -r sandbox && useradd -r -g sandbox -s /usr/sbin/nologin -d /tmp sandbox

WORKDIR /workspace
USER sandbox
CMD ["/bin/sh"]
