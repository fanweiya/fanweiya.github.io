# fanweiya

[fanweiya.github.io](https://fanweiya.github.io/) · Forward Deployed Engineer

The site is published directly from the root of `main`. Run `python -m http.server 8763 --bind 127.0.0.1` in this directory to preview it at [localhost](http://127.0.0.1:8763/).

## Content and interaction

- `main.js` holds the Chinese and English introduction. `clock.js` and `atmosphere.js` select the coastal illustration using the visitor’s local clock. Sound is opt-in.
- [Workbench](https://fanweiya.github.io/#lab) opens the vision viewer. `workbench.js` manages six fields, `sketches.js` renders the local simulations, and `shape.js` loads Three.js on demand.
- [Create an image](https://fanweiya.github.io/#generate) opens the image form. `generator.js` posts the prompt, preferred model and aspect ratio to the public image gateway only on submission. It reads the actual model from the response. Agnes requests can fall back to Z-Image. Images are decoded locally for preview and download. The page keeps no gallery or prompt history. Cancel stops the browser request and may leave an upstream job running.
- `assistant.js` contains the public profile and the streaming client. Sending a question shares it, the active experiment settings and results, and up to three recent exchanges with the configured public AI endpoint. The client keeps conversation history in memory. Only the language preference goes into local storage.

## Vision data

The sample inputs are AI-generated. SenseNova U1.5 Lite produced the coastal road. Z-Image produced the harbor and surf scenes. The static site serves model outputs computed on the same WebP images used for display. Moving the controls filters those outputs locally. The page does not upload samples or send image prompts to the chat assistant.

- [Torchvision Mask R-CNN ResNet-50 FPN](https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.detection.maskrcnn_resnet50_fpn.html) with COCO V1 weights produced boxes, scores and instance masks. The JSON stores candidates with scores of at least 0.10 in descending order. Each grayscale instance PNG packs eight binary masks at a mask probability of 0.5. The first index uses the least significant bit.
- [Torchvision LR-ASPP MobileNetV3 Large](https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.segmentation.lraspp_mobilenet_v3_large.html) produced semantic logits. After bilinear resizing to the source resolution, the two PNGs store each winning class and its softmax score rounded down to a whole percent. Background is excluded from the coverage statistic.
- [Depth Anything V2 Small](https://huggingface.co/depth-anything/Depth-Anything-V2-Small-hf) produced the relative inverse depth maps. Each was normalized separately to 0–255. The viewer shows the normalized value on a 0–1 scale. Values cannot be compared across scenes or converted directly to meters.

These are unlabeled examples. There is no ground truth for computing precision or recall. To check the viewer, select the harbor and change the threshold from 70% to 95%. Expect six boxes and then five. Instance mode shares this filter. Semantic mode starts at 60% pixel confidence and depth mode starts at 90% opacity.

## Deployment

GitHub Pages serves these files directly. All content in this repository, including the assistant instructions and public API address, is visible to visitors. The public bearer value is a placeholder. Keep credentials off the client and apply usage limits at the gateway.

## Credits

The site uses Bricolage Grotesque and Manrope, Three.js r187, and eventsource-parser 4.1.3. Their licenses are included alongside the fonts and scripts. The coastal illustrations were created for this site with AI.
