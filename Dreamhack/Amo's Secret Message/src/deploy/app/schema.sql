DROP TABLE IF EXISTS messages;

CREATE TABLE messages (
    secret_key TEXT NOT NULL PRIMARY KEY,
    username TEXT NOT NULL,
    message TEXT NOT NULL,
    hmac TEXT NOT NULL,
    secret INTEGER NOT NULL
);

INSERT INTO messages VALUES('secret_key', 'test_user', 'this is test message.','478a088d43b7f9e5290083ffec03cc323f62119e3430bdb67f8926933f8913fd', '0');
