# Cookie banner and privacy notice

- rbh-cookies.js: the banner every branch site loads.
- privacy-notice.html: master copy of the notice pasted into https://www.rbhealth.co.uk/privacy.html. Editing it here does not change the live page; paste it into Weebly.

## Install

Weebly > Settings > SEO > Header Code. Remove any other Google Analytics tag (and Mailchimp pop-up code), then add the site's lines below.

### mccannspharmacy.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-4ZJ3GFD199"></script>
```

### fishlockpharmacy.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-J1MXQ52LCE"></script>
```

### smarttschemist.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-JPDPT8EE1M"></script>
```

### hirshmanspharmacy.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-3LHC5PGCN2" data-mc="https://chimpstatic.com/mcjs-connected/js/users/b09ea3cbc1a0198d0c8d4f404/55203c5ba0a93ca627bcf1301.js"></script>
```

### skchemist.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-ZTC4HZJSMC"></script>
```

### colemanandleighspharmacy.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-WQ2G2GJ1RW"></script>
```

### riddingspharmacy.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-XGWT2W7DK4"></script>
```

### gordonshortchemist.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-XPVFQBPEDR"></script>
```

### cherrylanepharmacy.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-QZEYP1N9B4" data-mc="https://chimpstatic.com/mcjs-connected/js/users/b09ea3cbc1a0198d0c8d4f404/55203c5ba0a93ca627bcf1301.js"></script>
```

### tiffenbergschemist.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-6VKLNHEL6P"></script>
```

### scorah-chemists.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-87CFXQPZEW" data-mc="https://chimpstatic.com/mcjs-connected/js/users/b09ea3cbc1a0198d0c8d4f404/55203c5ba0a93ca627bcf1301.js"></script>
```

### cheshiretravelclinic.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-WVVRKJKYJW"></script>
```

### simpleweightloss.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-VWNMW79YDB"></script>
```

### pharmacyfirstliverpool.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-XC40TZQT0S"></script>
```

Home page video is embedded from youtube-nocookie.com.

### rbhealth.co.uk

```html
<!-- RBH cookie consent: one shared file in GitHub (rbh-site-data/modules/consent) -->
<script defer src="https://cdn.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js" data-ga="G-R3VGQ0CS8S"></script>
```

## Changing the banner

Edit rbh-cookies.js, test on one site, commit to main. Then open https://purge.jsdelivr.net/gh/rishi235/rbh-site-data@main/modules/consent/rbh-cookies.js to clear the CDN copy.
