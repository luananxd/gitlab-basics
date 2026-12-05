# Introduction

## Pre-requirements

It’s nice if you have a computer with Linux or macOS, because the most commands I use works only there. You also need
[Git](https://git-scm.com/install/) and [Node.js](https://nodejs.org/en/download) (or just install
[Node version manager](https://www.nvmnode.com/guide/download.html)). I recommend to check
[essential CLI commands](https://www.redhat.com/en/blog/20-essential-linux-commands-every-user) because this course
doesn’t focus on them.

## About the course

Hi guys! In this course I want to guide you through Gitlab CI/CD pipelines. I’m not heavily experienced release or
DevOps engineer, just a guy who had to dive into this topic. The small backstory.

It was my second month in new company and my first release. First steps went well, no problems. But then QA engineers
found a couple of bugs, so I needed to redeploy the release. I followed my checklist as previous time, but this time the
stage server fell down. I couldn’t understand why and how to fix it. I saw the error in CI/CD but I didn’t know what I
should do. People from other departments started to complain their requests can’t reach the server and there was created
an incident about this problem.

Fortunately, we solved this problem. Release engineers removed one job because it was outdated, but they forgot to
unlink it in frontend repository. This story motivated me to learn more about Gitlab and CI/CD, so that’s why we’re here
:)

I’ve watched several videos about CI/CD, but I couldn’t find something covering my problems and questions, so I used
official docs and AI (yeah, of course) to figure out. Now I want to share my knowledge because I think they would be
useful for other newbies like me couple of months ago.

We’ll start from manual deployment to automation via CI/CD. It shows which problems we faced at the past and why now
people use Gitlab Pipelines, Docker, Traefik and etc. to solve them. We'll create pipeline for two environments: test
and production. I promise it will be interesting — let’s get started :)
