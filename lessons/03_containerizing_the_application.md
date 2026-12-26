# Containerizing the application

## What will change?

Let’s teach Weathever German :) Open the language menu on the server before we start. After we deploy the Docker image,
we’ll see a new option, **Deutsch**. Choose it and the heading above the chart will read **Stündliche Vorhersage**.

## Why use Docker?

Imagine we remove an old icon from Weathever and [deploy the app by hand](02_manual_deploy.md) again. The icon is gone
from `dist/`, but there it is on the server, right where we left it :)

The first time we ran `scp`, it copied the icon along with the rest of the app. The second time, there was no icon to
copy. And `scp` had no reason to delete the old one.

We also have a separate Nginx config on the server. If a new version of the app needs a change there, we have to update
that file too.

Let’s put the app and its Nginx config in one package. We’ll try it on our computer first, then send the same package to
the server. Docker will help us do that.

## Our first Docker image

**On your computer**, [install Docker](https://docs.docker.com/get-started/get-docker/) and open a terminal in the
project root. The `lesson_3` branch already has the final [Dockerfile](../Dockerfile). We’ll start with a simpler
version.

The [German translations](../src/locale/de.json) are ready on `lesson_3`. Look for **Deutsch** in `languageOptions` in
[`WeatherSettings.vue`](../src/components/weather/WeatherSettings.vue). Keep the old app open in a tab so we can compare
the menus.

A _Dockerfile_ tells Docker how to build an _image_. Think of it as a package with our app and everything it needs to
run. When we run the app, Docker gives it its own space. We call it a _container_. How many images do we need for two
environments? Let’s see :)

### Build the app

Open `Dockerfile` and replace everything in it with these two lines.

```dockerfile
FROM node:24-alpine
WORKDIR /usr/src/app
```

`FROM` tells Docker which image to start with. We call it the _base image_. Ours has Node.js 24 on Alpine Linux.
`WORKDIR` sets the folder where we’ll run the next commands. Now add these three lines.

```dockerfile
COPY package.json .
COPY package-lock.json .
RUN npm ci
```

First, we copy the two files npm needs. Then `npm ci` installs the dependencies. Why not copy the whole project now?
Let’s say I fix a typo in a Vue component. The two files stay the same, so Docker can
[reuse the result](https://docs.docker.com/build/cache/optimize/) of `npm ci`. If we copy the whole project first,
Docker may install everything again.

Now let’s add the rest of the app.

```dockerfile
COPY . .
RUN npm run build
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0"]
```

Why two dots in `COPY . .`? The first one means “copy from our project folder”. The second means “copy to
`/usr/src/app`”. Docker runs `npm run build` when it builds the image. Later, when we start a container, Docker runs the
command in `CMD`. In our case, that’s the same Vite Preview server we used for the browser tests.

Wait a second. Does `COPY . .` copy `node_modules` from my computer too?

Nope. Take a look at [`.dockerignore`](../.dockerignore). It tells Docker to skip `node_modules`, `dist` and `*.tar`
files. Docker still copies `.env`. For this exercise, keep only your OpenWeather key in that file. Anyone who uses the
app can see the key. The [README](../README.md#openweather-api) shows how to set it up.

### Run the container locally

Make sure Docker is running. Then run these commands from the project root.

```sh
docker build -t weathever:preview .
docker run -d --rm --name preview -p 127.0.0.1:8081:4173 weathever:preview
```

`docker build` builds our image. We use `-t` to give it a name (`weathever`) and a _tag_ (`preview`). The dot tells
Docker to use the current folder. `docker run` starts a container called `preview`. The `-d` flag lets it run in the
background.

Why do we have two ports here? Open [the app](http://127.0.0.1:8081) and search for a city. Your browser sends a request
to port `8081` on your computer. Docker sends it to port `4173` inside the container. That’s where Vite Preview runs.

Compare the two language menus. Can you choose **Deutsch** on your computer? The server should still have the old list.
Let’s stop the container so we can use port `8081` again.

```sh
docker stop preview
```

We used `--rm`, so Docker removes the container when it stops. What about the image? Run `docker image ls`. It’s still
there :)

## Run Nginx inside the container

Our first container works, but it has a lot of tools we only needed during the build. Once `npm run build` finishes, the
whole app is in `dist/`. Nginx can serve those files on its own, just as it did in lesson 2.

Let’s split the build into two stages. Docker calls this a
[_multi-stage build_](https://docs.docker.com/build/building/multi-stage/). Replace the code in `Dockerfile` with this
version.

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

In the first stage, we build the app just like before. We give this stage a name, `build`. Now look at
`COPY --from=build` in the last line. See where the name comes from?

The second stage starts with Nginx. We copy [nginx.conf](../nginx.conf) from our project. Then we copy the files from
`dist/` in the first stage to `/usr/share/nginx/html`. Nginx serves the app from this folder. We leave Node.js and
`node_modules` in the first stage.

Open `nginx.conf`. Where did ports `8080` and `8081` go? Nginx now uses port `80` in each container. We’ll tell Docker
which port to use on the server.

| Environment | Port on the server | Port inside the container |
| ----------- | ------------------ | ------------------------- |
| Test        | `8080`             | `80`                      |
| Production  | `8081`             | `80`                      |

### Build once, run twice

Your computer and the server may use different CPU architectures. Let’s check which one the server uses. Run this
command **on your computer**. I’ll use `whethever` for the SSH alias and `weathever` for the image name.

```sh
ssh whethever "uname -m"
```

The [`--platform` flag](https://docs.docker.com/build/building/multi-platform/) tells Docker which system to build the
image for. If you see `x86_64`, use the command below. If you see `aarch64`, change `linux/amd64` to `linux/arm64`.

```sh
docker build --platform linux/amd64 -t weathever:1 .
docker image ls weathever
```

Look at the sizes of `weathever:preview` and `weathever:1`. See how much smaller the new image is? The `1` is the tag
for our first release. Let’s try it on our computer. If your computer can’t run this image, skip the next two commands.
We’ll check the app in the test environment later.

```sh
docker run -d --rm --name preview -p 127.0.0.1:8081:80 weathever:1
```

Open [the same address](http://127.0.0.1:8081) and search for a city again. This time Nginx serves the app. When you’re
done, stop the container.

```sh
docker stop preview
```

## Deploy the image

**On your computer**, run the [checks from the last lesson](02_manual_deploy.md#check-the-code). If you change the code,
build the image again. Now save the image to a file, copy it to the server and connect over SSH.

```sh
docker save -o weathever.tar weathever:1
ssh whethever "mkdir -p ~/images"
scp weathever.tar whethever:~/images/
ssh whethever
```

Yes, we’re still using `scp` :) This time we send just one file, `weathever.tar`. That old icon can stay on the server.
Nginx inside our container will serve the files we put in the image.

**On the server**, [install Docker Engine](https://docs.docker.com/engine/install/) if you haven’t done that yet. We’re
logged in as `root`, just like last time. The first command loads our image. The second checks the Nginx config inside a
temporary container.

```sh
docker load -i ~/images/weathever.tar
docker run --rm weathever:1 nginx -t
```

If you see an error, fix it first. Keep the old Nginx service running for now.

Can we start our containers now? Almost! The old Nginx service still uses ports `8080` and `8081`. We need to stop it
first. **Both environments will be offline** until we start their containers. Only do this on the server you use for
this course.

This time we’ll [publish the ports](https://docs.docker.com/engine/network/port-publishing/) on all the server’s network
interfaces. This means other people may be able to open the app too. Use your provider’s firewall to allow access only
from your IP address.

```sh
systemctl stop nginx
docker run -d --restart unless-stopped --name testing -p 8080:80 weathever:1
```

Open `http://<YOUR_SERVER_IP>:8080` in a new tab. Choose **Deutsch** and search for Berlin. Do you see **Stündliche
Vorhersage** above the chart? If **Deutsch** is missing after a refresh, check which image `testing` uses before you go
on.

Everything looks good? Let’s use the **same image** for production.

```sh
docker run -d --restart unless-stopped --name production -p 8081:80 weathever:1
docker ps
```

Look at the output of `docker ps`. You should see two containers, `testing` and `production`. Both use `weathever:1`.
Refresh `http://<YOUR_SERVER_IP>:8081`. Choose **Deutsch** and search for Berlin again. Do you see the same German
heading in both tabs?

If both environments work, disable the old Nginx service. This way it won’t start again when the server restarts.

```sh
systemctl disable nginx
```

What about our containers? Thanks to `--restart unless-stopped`, they start again when Docker restarts. If we stop one
by hand, it stays stopped.

### What if the app doesn’t open?

Run `docker ps -a` on the server. If `testing` keeps restarting, run `docker logs testing` to see the error. For
`production`, run `docker logs production`.

Want to go back to the old version? Stop and remove the containers. Then start the old Nginx service again. If you only
started `testing`, leave `production` out of the first two commands.

```sh
docker stop testing production
docker rm testing production
systemctl enable --now nginx
```

## Conclusion

So, how many images did we need? Just one :) We built it on our computer and used it to start two containers on the
server.

But I still have to build the image, save it, copy it to the server and start the containers. Can we do all that with
one command? We’ll try it in the next lesson with a Makefile.
