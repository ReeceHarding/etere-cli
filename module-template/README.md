# Make a module for Etere.AI

A module is one file, [`module.json`](module.json). It says what to show on the front of the module and where each row
tunes the radio. It is not a program: Etere.AI draws it with its own metal, glass and keys. The file explains itself line
by line.

## Try it on your Mac

1. Copy `module.json` and change it.
2. In Etere.AI open **Modules > Marketplace… > Open a file**. The module goes on the radio, and follows the file every
   time you save it. If something is wrong the window says what and where.

It needs the version of Etere.AI with the Modules menu. Without it you can still check the file, with Node.js 18 or later:

```
node check.mjs module.json
```

## Send it

Paste it at **[etereai.com/marketplace/submit](https://etereai.com/marketplace/submit/)**, where the terms are. We check it, answer
by mail, and publish it: from then on anybody adds it with one click.

What we look at: that the frequencies are right (tell us where they come from), that the words are clear, that it does
something the others do not.

## What a module can and cannot do

- It can list frequencies, say when they are on the air, light the one whose turn it is, and tune the radio.
- It cannot transmit, run code, read anything about the listener or connect to the internet.

Published modules are good examples: [time signals](https://etereai.com/marketplace/time-signals.json),
[DX beacons](https://etereai.com/marketplace/ncdxf-beacons.json).
