## QMS  

<img src="chall.png" width=600>

Express middleware re-encrypts the flag file on each request  

proto pollution in /config + ejs rce cve -> bruteforce candidate keys and write decrypted outputs to public file  

Flag: `DH{k1ll3d_tw0_b1rds_w1th_0n3_st0n3!_b3cbc5fb9cb5c865}`