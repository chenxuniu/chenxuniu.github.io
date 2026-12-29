
<h1 align="center">
AcadHomepage
</h1>

<div align="center">

[![](https://img.shields.io/github/stars/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/forks/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/issues/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/license/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io/blob/main/LICENSE)  | [中文文档](./docs/README-zh.md) 
</div>

<p align="center">A Modern and Responsive Academic Personal Homepage</p>

<p align="center">
    <br>
    <img src="docs/screenshot.png" width="100%"/>
    <br>
</p>

Some examples:
- [Demo Page](https://rayeren.github.io/acad-homepage.github.io/)
- [Personal Homepage of the author](https://rayeren.github.io/)

## Key Features
- **Automatically update google scholar citations**: using the google scholar crawler and github action, this REPO can update the author citations and publication citations automatically.
- **Support Google analytics**: you can trace the traffics of your homepage by easy configuration.
- **Responsive**: this homepage automatically adjust for different screen sizes and viewports.
- **Beautiful and Simple Design**: this homepage is beautiful and simple, which is very suitable for academic personal homepage.
- **SEO**: search Engine Optimization (SEO) helps search engines find the information you publish on your homepage easily, then rank it against similar websites.

## Quick Start

1. Fork this REPO and rename to `USERNAME.github.io`, where `USERNAME` is your github USERNAME.
1. Maintain Google Scholar citations with automatic and manual updates:
    1. `Update Scholar Citations` runs every Sunday at 11:00 PM in `America/Chicago`, following daylight saving time automatically. GitHub may delay scheduled runs. The workflow uses the [SerpApi Google Scholar Author API](https://serpapi.com/google-scholar-author-api) and can also be started from Actions using **Run workflow**. Add your API key as a repository Actions secret named `SERPAPI_KEY`; the existing name `SERPAPI` is also supported. Keys stay in the workflow environment and must never be committed to the repository. SerpApi is a third-party service, not an official Google API.
    1. Fetch the author publication list in pages of up to 100 articles, matching each paper's `citation_id` to its existing Scholar ID. A profile of fewer than 100 articles normally takes one API request per run. Transient server errors, connection errors, and timeouts get at most three attempts per page; authentication, quota, malformed data, and validation errors fail immediately. API errors never trigger direct Scholar fallback requests.
    1. Every tracked paper must be present with a valid count before the shared snapshot is replaced. SerpApi's explicit `cited_by.value: null` for an uncited article is normalized to zero; missing articles or missing citation fields are rejected. Failed requests, timeouts, missing papers, and invalid results fail the run and keep the previous snapshot. Updates older than `checked_on` are rejected. A previously positive count becoming zero needs manual verification, including when the API returns null. Ordinary nonzero count decreases are allowed.
    1. Manual fallback remains available: expand the complete publication list on the Scholar profile, then print it to PDF with the date visible, or provide dated screenshots. The manual method needs no API account or key.
    1. Match each paper by its title and `scholar_id` in `_data/publications.yml`. Update its count in `_data/google_scholar_citations.yml`, and set `checked_on` to the PDF's date. Only interpret a blank citation cell as zero when the paper's full row is present; keep previous data for any missing or unclear rows.
    1. The Publications summary counts listed papers and their citations. The scheduled update also reads all-time `h_index` and `i10_index` from the same SerpApi response. For manual updates, refresh both top-level values from Scholar's All column or remove both to calculate them from the listed papers.
    1. The shared snapshot updates citation badges on both the homepage and the full publications page. Verify the rendered badges, then commit and push the snapshot to publish it.
    1. Automatic success is not guaranteed, including with a hosted API. A failed run never resets the displayed counts. If the repository changes during fetching, the workflow stops instead of rebasing over newer manual edits; rerun it against the latest version.
    1. For local troubleshooting, install `google_scholar_crawler/requirements.txt`, set the `SERPAPI_KEY` environment variable, and run `python google_scholar_crawler/update.py --dry-run --verbose`. `serpapi` is the default for both the CLI and the scheduled workflow. `--provider requests` tests the direct HTML parser; `--provider scholarly` tests scholarly alone; legacy `--provider auto` uses scholarly (bounded to 60 seconds, because scholarly retries HTTP 403 indefinitely) and, after any scholarly failure, makes one request with the direct parser. The direct parser sends a browser User-Agent, because Scholar answers the default `python-requests` agent with HTTP 429. Direct Scholar access may still be blocked with HTTP 403/429, especially from GitHub-hosted runners.
    1. To diagnose a failed Actions run, enable **diagnostic** in **Run workflow**. This logs SerpApi HTTP status, pagination offsets, retry attempts, and article counts without logging API keys or response bodies, saving a snapshot, or rebuilding Pages. HTTP 200 alone is not sufficient: all tracked publications must still pass validation. The 180-second deadline bounds the entire operation. A fetch failure fails the workflow instead of being reported as a successful update.
1. Generate favicon using [favicon-generator](https://redketchup.io/favicon-generator) and download all generated files to `REPO/images`.
1. Modify the configuration of your homepage `_config.yml`:
    1. `title`: the title of your homepage
    1. `description`: the description of your homepage
    1. `repository`: USER_NAME/REPO_NAME  
    1. `google_analytics_id` (optional): google analytics ID
    1. SEO Related keys (optional): get these keys from search engine consoles (e.g. Google, Bing and Baidu) and paste here.
    1. `author`: the author information of this homepage, including some other websites, emails, city and univeristy.
    1. More configuration details are described in the comments.
1. Add your homepage content in `_pages/about.md`.
    1. You can use html+markdown syntax just same as jekyll.
    1. Publication citation badges are rendered by `_includes/publication-list.html`. To add a paper, set its `scholar_id` in `_data/publications.yml` to the suffix after the colon in its Scholar `citation_for_view=PROFILE_ID:PAPER_ID` URL, then add the verified count under the same ID in `_data/google_scholar_citations.yml`.
1. Your page will be published at `https://USERNAME.github.io`.

## Debug Locally

1. Clone your REPO to local using `git clone`.
1. Install Jekyll building environment, including `Ruby`, `RubyGems`, `GCC` and `Make` following [the installation guide](https://jekyllrb.com/docs/installation/#requirements).
1. Run `bash run_server.sh` to start Jekyll livereload server.
1. Open http://127.0.0.1:4000 in your browser.
1. If you change the source code of the website, the livereload server will automatically refresh.
1. When you finish the modification of your homepage, `commit` your changings and `push` to your remote REPO using `git` command.

# Acknowledges

- AcadHomepage incorporates Font Awesome, which is distributed under the terms of the SIL OFL 1.1 and MIT License.
- AcadHomepage is influenced by the github repo [mmistakes/minimal-mistakes](https://github.com/mmistakes/minimal-mistakes), which is distributed under the MIT License.
- AcadHomepage is influenced by the github repo [academicpages/academicpages.github.io](https://github.com/academicpages/academicpages.github.io), which is distributed under the MIT License.
