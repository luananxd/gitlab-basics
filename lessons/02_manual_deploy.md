# Manual deploy

## About the study project

In this course we're working with simple weather forecast SPA. It's written in Vue.js and uses OpenWeather API to obtain
information. I don't want to make it too complex, so we have only one page, several cards and 24-hours weather chart. It
has types, linter, and dead code checks, unit and e2e tests to ensure the code quality.

We start from renting VPS (Virtual Private Server). I'm not going to recommend any platforms or services, you can choose
anyone you like. Only things you need are IP-address and root user credentials. You also would like to have beautiful
name in the address bar, so you can buy a domain name. I'll use `wotabo.fun` further.

## Connect to the server

We'll start with a classic approach. Our fathers and their father used it to deploy applications. We'll build the app
locally, and then copy the build output to the server. First, we have to connect to the server. Just run this command
(it requires you to enter the password):

```sh
ssh "root@<YOUR_SERVER_IP>"
```

Well, we're on the server. It was quite easy, isn't it? But it's not so convenient to enter the password every time you
want to connect to the server. So, let's create the SSH-keys. They allows you to connect without password. Run the
following command to generate the SSH-keys pair:

```sh
ssh-keygen -t ed25519 -f "<PATH_TO_PUBLIC_KEY>" -C "Any comment"
```

The flat `-t` sets encryption method (Ed25519 it the most common, so we use it), the flag `-f` determine where to save
your keys, for example, I saved this course key in `~/.ssh/gitlab_course`. After this command you get two keys: public
and private. **Don't show or send** the last one anybody!

We have create the keys but the server doesn't know about them. Let's pass it our public key (it requires the user's
password):

```sh
ssh-copy-id -i "<PATH_TO_PUBLIC_KEY>" "root@<YOUR_SERVER_IP>"
```

And the last small trick :) The most of us can't remember the full server's IP, so let's create an alias. Just add this
code to SSH config (`~/.ssh/config`):

```txt
Host <YOUR_ALIAS>
  HostName <YOUR_SERVER_IP>
  User root
  AddKeysToAgent yes
  UseKeychain yes
  IdentitiesOnly yes
  IdentityFile <PATH_TO_PRIVATE_KEY>
```

After some manipulations, we can connect to the server like this. No passwords, no IPs, only user friendly alias :)

```sh
ssh "<YOUR_ALIAS>"
```

## Set up Nginx

All right, you're connected to the server. Let's install Nginx! Nginx is a lightweight web server that can serve files
such as HTML, CSS, and JavaScript. Once we deploy our app, Nginx will send those files to the browser. You can learn
more on the [Nginx websit](https://nginx.org).

Let's refresh the package lists and install Nginx. Run the following command on the server:

```sh
# Ubuntu, Debian
sudo apt update
sudo apt install nginx

# Fedora
sudo dnf install nginx

# Arch Linux
sudo pacman -Syu nginx
sudo systemctl enable --now nginx
```

Once the installation finishes, make sure Nginx is running and will start automatically when the server restarts:

```sh
sudo systemctl enable --now nginx
```

Hurray, we did it! Nginx is installed. Nginx comes with a default configuration at `/etc/nginx/nginx.conf`. We'll
replace it with the configuration for our app. Open the file in Nano. Copy the content from
[nginx.old.conf](../nginx.old.conf).

```sh
sudo nano /etc/nginx/nginx.conf
```

Our configuration defines three server blocks. One serves the test environment, where we can try the app before
releasing it. Another serves the production environment, where users will access the app. The third is a fallback that
shows the default Nginx page when a request doesn't match either environment.

Reload Nginx to apply the new configuration:

```sh
sudo nginx -t
sudo systemctl reload nginx
```

All right, Nginx is set up. Now we can build our app and copy the files to the server.

## Copy build output to the server

Before sending our app to the server, we have to make sure that the code meets our quality standards. Open a terminal in
the project root and run these commands one at a time:

```sh
npm run format:check
npm run lint:check
npm run types
npm run test:unit
npm run test:e2e
npm run dead-code:check
```

The first three commands check our code formatting, lint rules, and types. Unit tests check small parts of the app,
while end-to-end tests check how the app works when a user interacts with it. The last command helps us find unused
code.

If a check fails, read the output to see what went wrong. Fix the problem and run that check again before moving on.
Once all the checks pass, we can build the app for production.

```sh
npm run build
```

After the build succeeds, you'll find the files ready for deployment in the dist directory. We'll copy the same build to
both environments so we can try it in the test environment before sending it to production.

Run these commands from the project root. The first command creates the test directory on the server if it doesn't
exist. The second command copies the files from dist into that directory.

```sh
ssh "<YOUR_ALIAS>" "mkdir -p /usr/share/nginx/test"
scp -r dist/* "<YOUR_ALIAS>:/usr/share/nginx/test/"
```

When the copy finishes, open the test environment in your browser. Make sure the app loads and try one of its main
features. If everything works as expected, copy the same files to the production directory.

```sh
ssh "<YOUR_ALIAS>" "mkdir -p /usr/share/nginx/prod"
scp -r dist/* "<YOUR_ALIAS>:/usr/share/nginx/prod/"
```

The files may take some time to upload. Once the copy finishes, open the production environment
(`<YOUR_SERVER_API>:8081`) and make sure the app loads there too.

## Conclusion

Congratulations - you've finished your first deployment! You can now create an SSH key, add it to your SSH-agent, and
connect to the server using an alias. You've installed Nginx and set up two environments: testing and production. But
it's not perfect, isn't it? We did a lot of manual work. In the next lesson we'll solve this and some other problems in
current our approach.
