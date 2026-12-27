/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "9763e3ae5f6845a818377fb925e8f4e4"
  }, {
    "url": "pwa-512x512.png",
    "revision": "ecc7a67fa6012333a6414d0d3bc037b4"
  }, {
    "url": "pwa-192x192.png",
    "revision": "c6dc0085114fe36df35452d21f7c9429"
  }, {
    "url": "index.html",
    "revision": "e9c40c046c89277a1b85b1a0a711af51"
  }, {
    "url": "icon.svg",
    "revision": "e6c257c99013b2244b155c64c35c8fb4"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "280aa1ce5d7274bb284d5702cf35321d"
  }, {
    "url": "src/assets/images/scan_invoice_doc_1798191031135.jpg",
    "revision": "ada595ebc5d9a117da1f9c236ccaa4f4"
  }, {
    "url": "src/assets/images/scan_id_card_1798191031209.jpg",
    "revision": "b61a3c073a86c5beff4d4f6234e62553"
  }, {
    "url": "src/assets/images/scan_business_card_1798191031353.jpg",
    "revision": "398b4c1f236ec34897f71c7de6db3e42"
  }, {
    "url": "src/assets/images/scan_academic_notes_1798191030830.jpg",
    "revision": "e84f133d9dccff13b62d60d606e90747"
  }, {
    "url": "assets/purify.es-tjoRqKlB.js",
    "revision": null
  }, {
    "url": "assets/index.es-CdsLp3ut.js",
    "revision": null
  }, {
    "url": "assets/index-C2tygN5x.css",
    "revision": null
  }, {
    "url": "assets/index-BeSEXFRp.js",
    "revision": null
  }, {
    "url": "assets/html2canvas-Bxe0LY89.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "280aa1ce5d7274bb284d5702cf35321d"
  }, {
    "url": "icon.svg",
    "revision": "e6c257c99013b2244b155c64c35c8fb4"
  }, {
    "url": "pwa-192x192.png",
    "revision": "c6dc0085114fe36df35452d21f7c9429"
  }, {
    "url": "pwa-512x512.png",
    "revision": "ecc7a67fa6012333a6414d0d3bc037b4"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "9763e3ae5f6845a818377fb925e8f4e4"
  }, {
    "url": "manifest.webmanifest",
    "revision": "6f0f066c317e777676acc423a9d7e4a5"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
