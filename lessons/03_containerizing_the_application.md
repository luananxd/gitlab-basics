# Containerizing the application

Remember the question I asked at the end of the [previous lesson](02_manual_deploy.md)? If I delete a file from the
project and run `scp` again, will it disappear from the server?

Nope. Say I’ve removed an icon from the app. The next build won’t include it, but `scp` will happily leave the old copy
on the server. And what if I’ve changed the Nginx configuration too? I have to remember to copy that file separately.

I’d like to pack the app and its Nginx configuration together, try them on my computer and send the whole thing to the
server. That’s where Docker comes in.

## Our first Docker image

**On your computer**, [install Docker](https://docs.docker.com/get-started/get-docker/) and open a terminal in the
project root. If you’re following along with the course repository, run `git switch lesson_3`. You’ll find the finished
[Dockerfile](../Dockerfile) there. We’ll start with a simpler version and work our way back to it.

A **Dockerfile** tells Docker how to package our app and everything it needs to run into an **image**. A **container**
is an isolated instance of that image. How many images do we need for our two environments? Let’s see :)

### Build the app

Replace the contents of `Dockerfile` with these two lines:

```dockerfile
FROM node:24-alpine
WORKDIR /usr/src/app
```

`FROM` selects our **base image**. We need Node.js to build our Vue app, so we’ll start with Node.js 24 on Alpine Linux.
`WORKDIR` sets the working directory inside the image. Let’s copy the files npm needs into that directory:

```dockerfile
COPY package.json .
COPY package-lock.json .
RUN npm ci
```

Why copy just two files? If I fix a typo in a Vue component, my dependencies stay the same. Docker can
[reuse the result](https://docs.docker.com/build/cache/optimize/) of `npm ci` on the next build. If I copy the whole
project first, even that tiny change can make Docker install the dependencies all over again.

Now add the rest of the app:

```dockerfile
COPY . .
RUN npm run build
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0"]
```

The first dot in `COPY . .` means the project directory we’ll pass to Docker. The second means our working directory
inside the image. `RUN` builds the app while Docker builds the image. `CMD` tells Docker what to run when we start a
container. Remember Vite Preview from our end-to-end tests? We’ll use it again.

Wait a second. Did we just copy our local `node_modules` over the dependencies we installed with `npm ci`?

Have a look at [`.dockerignore`](../.dockerignore). It tells Docker which files to leave out. You’ll find
`node_modules`, `dist` and `*.tar` there. Our course project **does** copy `.env`, so make sure it contains only the
OpenWeather key for this exercise. If you haven’t set it up yet, follow the [README](../README.md#openweather-api). As
we saw in the previous lesson, anyone using the app can see that key.

### Run the container locally

Make sure Docker is running, then run these commands from the project root:

```sh
docker build -t weathever:preview .
docker run -d --rm --name preview -p 127.0.0.1:8081:4173 weathever:preview
```

The first command builds the image. `-t` gives it a name and a tag, and the dot at the end tells Docker to use the
current directory. The second command starts a container named `preview` in the background (`-d`).

What’s going on with all those numbers? Vite listens on port `4173` inside the container. Docker forwards requests from
port `8081` on your computer to that port. Open [the app](http://127.0.0.1:8081) and search for a city.

It works? Great! Let’s stop the container so we can reuse port `8081`:

```sh
docker stop preview
```

We used `--rm`, so Docker removes the container when it stops. The image is still there. You can check with
`docker image ls`.

## Run Nginx inside the container

We needed Node.js, npm and all those dependencies to build the app. But what did we actually send to the server in the
previous lesson? Just the files from `dist/`. Why carry everything else around?

Let’s use a [multi-stage build](https://docs.docker.com/build/building/multi-stage/). Replace the contents of your
`Dockerfile` with the following:

```dockerfile
FROM node:24-alpine AS build
WORKDIR /usr/src/app

COPY package.json .
COPY package-lock.json .
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.30.5-alpine AS static

COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /usr/src/app/dist /usr/share/nginx/html
```

The first stage should look familiar. We’ve named it `build` so we can refer to it in the last line.

The second `FROM` starts a fresh stage with Nginx. We copy [nginx.conf](../nginx.conf) from our project and `dist/` from
the `build` stage. Nginx serves those files from `/usr/share/nginx/html`. The final image contains neither Node.js nor
our `node_modules` directory.

Open `nginx.conf`. Where did ports `8080` and `8081` go? Nginx now listens on port `80` inside each container. Docker
takes care of the ports on the server.

| Environment | Port on the server | Port inside the container |
| ----------- | ------------------ | ------------------------- |
| Test        | `8080`             | `80`                      |
| Production  | `8081`             | `80`                      |

### Build once, run twice

There’s one small detail to check before we build the image. Your computer and the server might use different CPU
architectures. **On your computer**, check the server’s architecture using the SSH alias from the previous lesson. I’ll
keep using `whethever` for the server and `weathever` for the Docker image.

```sh
ssh whethever "uname -m"
```

If you see `x86_64`, use `linux/amd64` as shown below. For `aarch64`, use `linux/arm64`. The
[`--platform` flag](https://docs.docker.com/build/building/multi-platform/) tells Docker which platform to build for.

```sh
docker build --platform linux/amd64 -t weathever:1 .
docker image ls weathever
```

Compare the sizes of the two images. See how much space we saved by leaving the build tools behind? We’ll use `1` as the
tag for our first release. Let’s try it locally. If your computer can’t run images for the server’s architecture, skip
the local preview and check the app in the test environment below.

```sh
docker run -d --rm --name preview -p 127.0.0.1:8081:80 weathever:1
```

Open [the same address](http://127.0.0.1:8081) and try the same city search. This time Nginx is serving the app. When
you’re done, stop the preview container:

```sh
docker stop preview
```

## Deploy the image

**On your computer**, run the [checks from the previous lesson](02_manual_deploy.md#check-the-code) before deploying. If
you change the code, rebuild the image. Then save it to a file and copy it to the server:

```sh
docker save -o weathever.tar weathever:1
ssh whethever "mkdir -p ~/images"
scp weathever.tar whethever:~/images/
ssh whethever
```

Yes, we’re still using `scp` :) But now we’re sending one archive. When we start a new container, Nginx will serve only
the files packaged in the image. That old file we left on the server won’t be in the way anymore.

**On the server**, [install Docker Engine](https://docs.docker.com/engine/install/) if you haven’t already. We’re logged
in as `root`, just like in the previous lesson. Load the image and check the Nginx configuration:

```sh
docker load -i ~/images/weathever.tar
docker run --rm weathever:1 nginx -t
```

If the check fails, leave the current Nginx service running and fix the error first.

Remember who’s using ports `8080` and `8081` right now? The Nginx service we installed in the previous lesson. Stopping
it takes **both environments** offline until we start their containers. Let’s do this on our course server only.

This time we’ll [publish the ports](https://docs.docker.com/engine/network/port-publishing/) on all network interfaces
so we can reach the app from our computer. Use your provider’s firewall to limit access to your IP address.

```sh
systemctl stop nginx
docker run -d --restart unless-stopped --name testing -p 8080:80 weathever:1
```

Open `http://<YOUR_SERVER_IP>:8080` and check the forecast. If everything looks good, start production from the **same
image**:

```sh
docker run -d --restart unless-stopped --name production -p 8081:80 weathever:1
docker ps
```

You should see two containers, `testing` and `production`, both running `weathever:1`. Open
`http://<YOUR_SERVER_IP>:8081` and try the same search.

Once both environments work, disable the old Nginx service so it won’t try to grab those ports after a reboot:

```sh
systemctl disable nginx
```

We used `--restart unless-stopped` so Docker will start the containers again when the Docker daemon restarts, unless
we’ve stopped them ourselves.

### What if the app doesn’t open?

Run `docker ps -a` on the server. If the test container keeps restarting, check `docker logs testing`. For production,
use `docker logs production`.

If you need to bring the previous deployment back, stop the containers you started, remove them and start the old Nginx
service again. If you’ve only started `testing`, leave `production` out of both commands.

```sh
docker stop testing production
docker rm testing production
systemctl enable --now nginx
```

## Conclusion

So, how many images did we need? Just one :) We built it on our computer and started two containers from it on the
server.

But I still have to remember how to build the image, save it, send it to the server and start the containers. Wouldn’t
it be nice to type just one command? That’s what we’ll do in the next lesson with a Makefile.
