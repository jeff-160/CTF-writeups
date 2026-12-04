FROM eclipse-temurin:17-jdk-jammy

ENV USER=jinny
ENV PORT=8000

RUN adduser --disabled-password -u 1337 $USER

WORKDIR /app

COPY ./deploy/flag /
COPY ./deploy/Invitation-0.0.1-SNAPSHOT.jar .

USER $USER
EXPOSE $PORT

CMD ["java","-jar","./Invitation-0.0.1-SNAPSHOT.jar"]