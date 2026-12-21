# Introduction

Hi guys! In this course, we’ll build a GitLab CI/CD pipeline for a small weather app called Weathever.

I’m no expert in release engineering or DevOps. I’m just a guy who had to dive into this topic. Here’s a little
backstory.

It was my second month at a new company, and I was handling my first release. Everything went well at first. Then our QA
engineers found a couple of bugs, so I had to deploy the app again. I followed the same checklist as before, but this
time the staging server went down.

I could see the error in the GitLab pipeline, but I had no idea what to do about it. People from other departments
started complaining that their requests weren’t getting through, and someone opened an incident.

Fortunately, we figured it out. Our release engineers had removed an outdated job, but the pipeline in our frontend
repository still referenced it.

That’s when I realized I knew how to follow the checklist, but I didn’t really understand what the pipeline was doing. I
watched a few videos about CI/CD, but I couldn’t find answers to my questions. So I turned to the official docs and AI
(yeah, of course). Now I want to share what I learned with other newbies like me :)

## What are CI and CD?

With **continuous integration (CI)**, we frequently merge small changes into a shared branch. Automated checks and tests
let us know if we’ve broken something while we still remember what we changed :)

![Our GitLab pipeline running code quality checks and tests](../assets/working_pipeline.png)

With **continuous delivery (CD)**, we automate the steps that get the app ready for release. We still decide when to
deploy it to production. If every change that passes the checks goes live automatically, that’s **continuous
deployment**.

## What we’ll do

So, what’s the first thing we’ll do in a GitLab CI/CD course? Deploy the app by hand :)

We’ll use Docker and a Makefile to get the whole process down to one command. Then we’ll build a GitLab pipeline to
check our code and deploy the app to our test environment. We’ll deploy the same Docker image to production with one
click and learn how to roll back if something goes wrong.

## What you’ll need

I recommend Linux or macOS because that’s what the commands in this course are written for. If you’re new to the
terminal, have a look at these
[essential CLI commands](https://www.redhat.com/en/blog/20-essential-linux-commands-every-user).

You’ll need a GitLab account, [Git](https://git-scm.com/install/), [Node.js](https://nodejs.org/en/download) 24 and npm.
Fork the course repository on GitLab, include all branches and clone your fork. Run `git switch lesson_1` in the project
root to get the starting files. If you use `nvm`, run `nvm install` in the project root to get the version from
[`.nvmrc`](../.nvmrc).

The [README](../README.md) explains how to install the dependencies, set up your OpenWeather API key and run the tests.

For the next lesson, you’ll also need a Linux server you can connect to over SSH as root. When you’re ready, run
`git switch lesson_2` and open `lessons/02_manual_deploy.md`.

I promise it’ll be interesting. Let’s get started :)
