FROM litespeedtech/openlitespeed:1.7.18-lsphp80

COPY litespeed.conf /usr/local/lsws/conf/httpd_config.conf
COPY vhconf.conf /usr/local/lsws/conf/vhosts/Example/vhconf.conf

EXPOSE 8001

CMD ["/usr/local/lsws/bin/lswsctrl", "start"]
