# Contributing

Bug reports, ideas and pull requests are welcome.

**Reporting a problem.** Say which version of Etere.AI and macOS you have, the output of `etere doctor`, and what you typed
or asked. Leave out callsigns, node numbers and locators you do not want public.

**Changing the code.** Node.js 18 or later, no dependencies and none wanted. The tests need neither the app nor a radio:

```sh
node --test
```

**What will not be merged.** Anything that keys a transmitter, answers the SÌ on the app's screen in the listener's place,
opens a network port, or follows instructions found in text received over the air.

**How changes travel.** The package lives next to the app in a private repository and is copied here at each release. A
pull request accepted here is carried over there by hand, with your name in the commit.

`etere-tools.json` is shared with the app: a tool added only here has nothing to answer it. Open an issue first.
