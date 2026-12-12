const config = {};

config.HOST = "127.0.0.1:8000";
config.BASE_URL = `http://${config.HOST}`;

config.roleKey = function(uid) {
  return `user:${uid}:role`;
};

config.profileKey = function(uid) {
  return `user:${uid}:profile`;
};

config.addSessionData = function(obj, key, value) {
  return Object.assign({}, obj, {
    [key]: value
  });
};

config.login = function(name, password, email, uid) {
  return {
    uid,
    name,
    password,
    email,
    profile: {
      url: `${config.BASE_URL}/profile/${uid}`,
      isRender: false
    }
  };
};

config.isLocalhost = function(ip) {
  return ip === "::1" || ip === "127.0.0.1" || ip === "::ffff:127.0.0.1";
};

module.exports = config;
