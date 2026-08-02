import { drawUploadScenery } from './zones/UploadRenderer.js';
import { drawThumbnailScenery } from './zones/ThumbnailRenderer.js';
import { drawNumbersScenery } from './zones/NumbersRenderer.js';
import { drawVisualNovelScenery } from './zones/VisualNovelRenderer.js';
import { drawTrendScenery } from './zones/TrendRenderer.js';
import { drawScopeScenery } from './zones/ScopeRenderer.js';
import { drawCommentsScenery } from './zones/CommentsRenderer.js';
import { drawDiscoveryScenery } from './zones/DiscoveryRenderer.js';
import { drawFinalScenery } from './zones/FinalRenderer.js';

const DRAWERS = Object.freeze({
  upload: drawUploadScenery,
  thumbnails: drawThumbnailScenery,
  numbers: drawNumbersScenery,
  'visual-novel': drawVisualNovelScenery,
  trends: drawTrendScenery,
  comments: drawCommentsScenery,
  scope: drawScopeScenery,
  discovery: drawDiscoveryScenery,
  final: drawFinalScenery,
});

export class ZoneRenderer {
  draw(ctx, zone, state) {
    DRAWERS[zone.id]?.(ctx, zone, state);
  }
}
