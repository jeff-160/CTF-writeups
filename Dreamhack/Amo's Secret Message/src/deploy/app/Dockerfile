FROM python:3.10-slim-buster

ENV USER=dreamhack
ENV PORT=8002

RUN pip install --upgrade pip
RUN adduser --disabled-password -u 1337 $USER

WORKDIR /app

COPY . /app
COPY ./flag /
RUN pip install -r requirements.txt


EXPOSE $PORT

CMD ["gunicorn", "-w", "1", "-b", "0.0.0.0:8002", "app:app", "--worker-class=gevent"]