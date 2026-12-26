# Manual deployment

## What will change?

We’ll put Weathever on our server for the first time. We’ll use the app from `lesson_2` as it is. By the end of the
lesson, we’ll be able to look up Berlin’s forecast on port `8080` (test) and then on port `8081` (production).

## About the project

In this course we’re working with Weathever, a small weather app written in Vue.js. It gets the forecast from
OpenWeather. I didn’t want to make it too complicated, so we have just one page, a few cards and a chart showing how the
temperature changes during the day.

![Weathever showing the weather forecast](../assets/app_preview.png)

We’ll start with a classic approach. Our fathers and their fathers before them used it to deploy applications :) We’ll
build the app once on our computer and copy the same files to the server twice. First to test, then to production.

For this lesson, a fresh Ubuntu _VPS (Virtual Private Server)_ will do. You can choose any provider you like. You’ll
need the server’s IP address and SSH access as `root`. We’ll replace the Nginx configuration, so use a separate server
for the course. You don’t need a domain name.

## Connect to the server

**On your computer**, replace `<YOUR_SERVER_IP>` with your server’s IP address and run:

```sh
ssh "root@<YOUR_SERVER_IP>"
```

The first time you connect, SSH will ask the server password. Check the email from your provider and enter the password.
Well, we’re on the server. Now let’s disconnect :)

```sh
exit
```

Why did we do that? We know how to connect, but I don’t want to type the password every time I deploy the app. Let’s set
up an SSH key. If you already use a key to connect to this server, skip to the alias and use your existing key.

### Create an SSH key pair

**Back on your computer**, run the following command and choose a passphrase when prompted. If you already have a key
called `gitlab_course`, pick a different name and use it throughout this lesson.

```sh
ssh-keygen -t ed25519 -f ~/.ssh/gitlab_course -C "GitLab course"
```

The `-t` flag selects the key type, `-f` tells [ssh-keygen](https://man.openbsd.org/ssh-keygen) where to save the
private key and `-C` adds a comment to help you recognize it. You’ll get two files:

- `~/.ssh/gitlab_course` is your _private key_. Keep it on your computer and don’t share it with anyone.
- `~/.ssh/gitlab_course.pub` is your _public key_. This is the one we’ll copy to the server.

```sh
ssh-copy-id -i ~/.ssh/gitlab_course.pub "root@<YOUR_SERVER_IP>"
```

### Give the server a name

One last little trick :) I can never remember my server’s IP address, so I’ll give it an _alias_. I’ll use `whethever`
throughout the course. If you already use that name for another server, choose a different one. Add these lines to
`~/.ssh/config` on your computer. Create the file if it doesn’t exist and replace `<YOUR_SERVER_IP>` with the same IP
address you used earlier.

```txt
Host whethever
  HostName <YOUR_SERVER_IP>
  User root
  AddKeysToAgent yes
  IdentitiesOnly yes
  IdentityFile ~/.ssh/gitlab_course
```

Now we can type this:

```sh
ssh whethever
```

SSH may ask for your key’s passphrase. If it asks for the server password again, check that `IdentityFile` points to
your private key and that you copied the matching `.pub` file to the server.

## Set up Nginx

All right, we’re on the server again. Let’s install [Nginx](https://nginx.org/en/docs/beginners_guide.html)! When
someone opens our app in a browser, Nginx will send them the HTML, CSS, JavaScript and images we’ve built.

**On the server**, run the commands for your Linux distribution. We’re logged in as `root`, so we can run them without
`sudo`.

| Distribution     | Install Nginx                     |
| ---------------- | --------------------------------- |
| Ubuntu or Debian | `apt update && apt install nginx` |
| Fedora           | `dnf install nginx`               |
| Arch Linux       | `pacman -Syu nginx`               |

Start Nginx and make sure it starts automatically when the server restarts:

```sh
systemctl enable --now nginx
```

So, how do we run two versions of the same app on one server? We’ll give each environment its own port and directory.

| Environment | Port   | Directory on the server |
| ----------- | ------ | ----------------------- |
| Test        | `8080` | `/usr/share/nginx/test` |
| Production  | `8081` | `/usr/share/nginx/prod` |

If your server or provider has a firewall, make sure your computer can reach both ports.

Let’s back up the original configuration and open it in your favorite editor. I’ll use Nano.

```sh
cp -n /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup
nano /etc/nginx/nginx.conf
```

Replace the contents of the file with `nginx.conf` from the `lesson_2` branch. If you’re using Fedora or Arch Linux,
keep the `user` directive from your original configuration in place of `user www-data;`.

Save the file and run:

```sh
nginx -t && systemctl reload nginx
```

The first command checks the configuration. The second runs only if the check passes. If you see an error, fix it and
try again before moving on.

That’s it for the server. Let’s go back to our computer.

```sh
exit
```

## Check the code

**On your computer**, open a terminal in the project root. If you haven’t set up the app yet, follow the
[README](../README.md) to install the dependencies and Chromium and set up your OpenWeather API key.

Use a separate key for this exercise. [Vite includes it in the JavaScript](https://vite.dev/guide/env-and-mode) we’ll
send to the browser, so anyone who can open the app can see it.

Before sending our app to the server, let’s run these commands one at a time:

```sh
npm run format:check
npm run lint:check
npm run types
npm run test:unit
npm run dead-code:check
```

The first three commands check our formatting, lint rules and types. _Unit tests_ check small parts of the app. The last
command helps us find unused code.

If a check fails, read the output to see what went wrong. Fix the problem and run that check again before moving on.

## Build the app and deploy it

Wait a second. Didn’t we forget the _end-to-end tests_?

Our [Playwright configuration](../playwright.config.ts) uses [Vite Preview](https://vite.dev/guide/cli#vite-preview) to
serve the files from `dist/`. So we need to build the app first. Once the build succeeds, run the tests:

```sh
npm run build && npm run test:e2e
```

Playwright opens the app in a browser and tries things a user might do, like searching for a city. If you change the
code to fix a failing test, run the whole command again so you’re testing the latest build.

### Deploy to test

Once the tests pass, run these commands from the project root on your computer:

```sh
ssh whethever "mkdir -p /usr/share/nginx/test"
scp -r dist/* whethever:/usr/share/nginx/test/
```

The first command creates the test directory on the server if it doesn’t exist. The second copies the contents of
`dist/` into it. Notice how we ran `mkdir` on the server without leaving our local terminal?

Open `http://<YOUR_SERVER_IP>:8080` in your browser. See Weathever? Search for Berlin, select it and check the forecast.
Now open `http://<YOUR_SERVER_IP>:8081` in another tab. On a fresh server, you won’t see Weathever there yet. Why?

### Deploy to production

Everything works? Great! Should we run `npm run build` again? Nope. We’ve just tested the files in `dist/`, so let’s
deploy those exact files.

```sh
ssh whethever "mkdir -p /usr/share/nginx/prod"
scp -r dist/* whethever:/usr/share/nginx/prod/
```

Refresh the tab on port `8081` and search for Berlin again. Can you see the forecast in both tabs? Congratulations,
you’ve finished your first deployment!

## Conclusion

Now imagine I’ve just fixed a typo. Which of these commands do I have to run again? And what happens if I delete a file
from the project? Will `scp` delete it from the server too?

In the next lesson, we’ll use Docker to package the app and its Nginx configuration together. You’ll find
`lessons/03_containerizing_the_application.md` on the `lesson_3` branch.
