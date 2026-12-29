/* LiveTown, walking, vehicles, traffic and swimming. */
(root => {
  'use strict';
  const L = root.LG;

  const { clamp, DAY, RIDES, isChild, spared, cap } = L;
  let N = L.N,
    M = L.mid(),
    H = L.N / 2 - 0.5;
  L.sizers.push(n => {
    N = n;
    M = n / 2 - 1;
    H = n / 2 - 0.5;
  });

  L.mixin(
    class {
      /* Personal space: people look ahead and step aside, usually to their right, instead of walking through each other */
      solid(q) {
        return !q.baby && !q.carry && !q.dead && !(q.act?.phase === 'do' && (q.act.aff === 'sleep' || q.act.act === 'shelter'));
      }
      gap(c, q) {
        return c.ride || q.ride ? 0.62 : 0.23 * ((c.size || 1) + (q.size || 1));
      }
      clear(c, x, y, k) {
        // would this step bring them into someone they are not already leaving?
        for (const q of this.near_) {
          const R = this.gap(c, q) * k,
            d = Math.hypot(q.x - x, q.y - y);
          if (d < R && d < Math.hypot(q.x - c.x, q.y - c.y)) return false;
        }
        return true;
      }
      stepAlong(c, a, v) {
        const s = this.s,
          ram = a.act === 'runover' && c.ride;
        this.near_ = ram
          ? []
          : s.cits.filter(
              q => q !== c && Math.abs(q.x - c.x) < 1.9 && Math.abs(q.y - c.y) < 1.9 && this.solid(q) && !!q.act?.wet === false
            );
        c.slow = (c.slow || 0) + 1;
        const parked = a.mount
          ? []
          : (s.rides || []).filter(r => !r.rider && Math.abs(r.x - c.x) < 1.9 && Math.abs(r.y - c.y) < 1.9);
        if (c.path.length > 1 && !a.mount) {
          const p = c.path[0],
            q = c.path[1],
            X = p % N,
            Y = (p / N) | 0;
          if (
            (X - c.x) * ((q % N) - X) + (Y - c.y) * (((q / N) | 0) - Y) < -0.02 &&
            Math.hypot(X - c.x, Y - c.y) < 0.75 &&
            Math.abs((q % N) - c.x) + Math.abs(((q / N) | 0) - c.y) < 1.45
          )
            c.path.shift();
        } // a new route may start at the tile just left: never step back for it
        if (c.path.length < 3 && !c.ride) {
          const e = c.path[c.path.length - 1],
            X = e % N,
            Y = (e / N) | 0,
            d = Math.hypot(X - c.x, Y - c.y);
          if (
            d < 1.35 &&
            this.walk(Math.round(c.y) * N + Math.round(c.x)) &&
            this.near_.some(
              q =>
                !q.ride &&
                Math.hypot(q.x - X, q.y - Y) < this.gap(c, q) &&
                Math.hypot(q.x - q.px, q.y - q.py) < 0.05 &&
                Math.hypot(q.x - c.x, q.y - c.y) < this.gap(c, q) + 0.45
            )
          ) {
            c.path = [];
            c.stuck = c.slow = 0;
            if (a.mount) {
              this.mount(c);
            }
            return;
          }
        } // someone already stands there: stop beside them
        while (v > 0.001 && c.path?.length) {
          const i = c.path[0],
            X = i % N,
            Y = (i / N) | 0,
            last = c.path.length === 1;
          if (!this.walk(i)) {
            c.path = null;
            return;
          }
          const dx = X - c.x,
            dy = Y - c.y,
            d = Math.hypot(dx, dy);
          const reach = () => {
            c.path.shift();
            c.stuck = c.slow = 0;
            if (a.mount?.at === i) {
              this.mount(c);
              return true;
            }
          };
          if (!last && d < 0.4) {
            if (reach()) return;
            continue;
          }
          if (d < 1e-6) {
            if (reach()) return;
            continue;
          }
          let ux = dx / d,
            uy = dy / d,
            px = 0,
            py = 0;
          if (c.slow > 24) {
            const m = Math.min(v, d) * 0.7;
            c.x += ux * m;
            c.y += uy * m;
            if (d - m < 0.05) {
              c.x = X;
              c.y = Y;
              if (reach()) return;
            }
            return;
          } // dodging has gone nowhere: walk on
          for (const q of [...this.near_, ...parked]) {
            const rx = q.x - c.x,
              ry = q.y - c.y,
              ahead = rx * ux + ry * uy,
              side = rx * -uy + ry * ux,
              R = (q.kind ? 0.6 : this.gap(c, q)) + 0.12;
            if (ahead < -0.05 || ahead > 1.5 || Math.abs(side) > R) continue;
            const w = ((((1.5 - ahead) / 1.5) * (R - Math.abs(side))) / R) * 2.4,
              g = c.lean && s.t - c.leanT < 9 ? c.lean : (c.lean = side < -0.06 ? 1 : -1);
            c.leanT = s.t;
            px += -uy * g * w;
            py += ux * g * w;
          } // side > 0: they are on one hand, so lean to the other
          const m = Math.min(v, d),
            tryStep = (x, y, k) => {
              const l = Math.hypot(x, y) || 1,
                nx = c.x + (x / l) * m,
                ny = c.y + (y / l) * m;
              if (!this.walk(Math.round(ny) * N + Math.round(nx)) || !this.clear(c, nx, ny, k)) return false;
              c.x = nx;
              c.y = ny;
              return true;
            };
          if (px || py) c.dodges = (c.dodges || 0) + 1;
          const L = c.lean || 1;
          if (
            tryStep(ux + px, uy + py, 1) ||
            tryStep(ux, uy, 1) ||
            ((c.stuck || 0) > 2 &&
              (tryStep(-uy * L + ux * 0.5, ux * L + uy * 0.5, 1) ||
                ((c.stuck || 0) > 7 &&
                  tryStep(uy * L + ux * 0.5, -ux * L + uy * 0.5, 1) &&
                  ((c.lean = -L), (c.leanT = s.t), true))))
          ) {
            v -= m;
            c.stuck = Math.max(0, (c.stuck || 0) - 0.5);
            if (Math.hypot(X - c.x, Y - c.y) < 0.02) {
              c.x = X;
              c.y = Y;
              if (reach()) return;
            }
            if (c.stuck > 0 || px || py) {
              if (last && Math.hypot(X - c.x, Y - c.y) < 0.55) {
                if (reach()) return;
              }
            }
            continue;
          }
          c.stuck = (c.stuck || 0) + 1;
          if (last && d < 1.5) {
            reach();
            return;
          } // the spot is taken: stop beside it
          if (c.stuck > 8 && tryStep(ux, uy, c.stuck > 16 ? 0.3 : 0.7)) {
            if (c.stuck > 24) c.stuck = 0;
          }
          return; // a tight crowd: squeeze past slowly
        }
      }
      spread() {
        // nobody stands inside anybody else: overlapping people shuffle apart
        const L = this.s.cits.filter(q => this.solid(q));
        for (let i = 0; i < L.length; i++)
          for (let j = i + 1; j < L.length; j++) {
            const a = L[i],
              b = L[j];
            if (a.act?.act === 'douse' && b.act?.act === 'douse' && a.act.phase === 'do' && b.act.phase === 'do') continue;
            if (a.act?.act === 'runover' || b.act?.act === 'runover' || !!a.act?.wet !== !!b.act?.wet) continue;
            let dx = b.x - a.x,
              dy = b.y - a.y,
              d = Math.hypot(dx, dy);
            const R = this.gap(a, b);
            if (d >= R) continue;
            if (d < 0.01) {
              const g = ((a.id * 7 + b.id * 13) % 63) / 10;
              dx = Math.cos(g);
              dy = Math.sin(g);
              d = 1;
            }
            const p = Math.min(0.12, (R - Math.hypot(b.x - a.x, b.y - a.y)) / 2 + 0.01),
              move = (q, k) => {
                const x = q.x + (dx / d) * p * k,
                  y = q.y + (dy / d) * p * k,
                  t = Math.round(y) * N + Math.round(x);
                if (q.act?.wet ? this.wet(t) : this.open(t) || this.iced(t)) {
                  q.x = x;
                  q.y = y;
                  return true;
                }
              };
            if (a.ride) move(b, 2);
            else if (b.ride) move(a, -2);
            else {
              const m1 = move(a, -1),
                m2 = move(b, 1);
              if (!m1 && m2) move(b, 1);
              if (!m2 && m1) move(a, -1);
            }
          }
      }
      /* Transport: shared by the town, parked where the last rider left it */
      firstRides() {
        this.s.rides = [];
        for (const [k, x, y] of [
          ['horse', 10, 10],
          ['wagon', 15, 11],
          ['car', 12, 16]
        ])
          this.addRide({ type: k }, [x + M - 12, y + M - 12], k === 'car' ? this.driver() : null);
      }
      addRide(card, at, owner) {
        const s = this.s,
          i = this.freeNear(at ? at[1] * N + at[0] : 3 * N + M),
          k = RIDES[card.type] ? card.type : 'horse',
          n = s.rides.filter(r => r.kind === k).length;
        const r = {
          id: s.nid++,
          kind: k,
          name: card.name || cap(k) + (n ? ' ' + (n + 1) : ''),
          body: card.body || '',
          accent: card.accent || '',
          effect: card.effect || '',
          x: i % N,
          y: (i / N) | 0,
          face: 0,
          bay: null,
          rider: null,
          trips: 0,
          owner: owner?.id ?? null,
          holder: null
        };
        {
          const q = at?.exact ? null : this.freeSpot(r.x, r.y, r);
          if (q) {
            r.x = q.x;
            r.y = q.y;
            r.face = q.f;
          }
        }
        s.rides.push(r);
        return r;
      }
      may(c, r) {
        const o = r.owner && this.c(r.owner);
        return (
          !o ||
          o === c ||
          r.holder === c.id ||
          c.partner === o.id ||
          c.parents?.includes(o.id) ||
          ((o.rel[c.id] || 0) > 40 && this.trust(o, c) > 15)
        );
      } // people the owner likes and trusts may borrow it
      canRide(c, k) {
        return !c.baby && !c.expecting && !['beast', 'bird'].includes(c.body) && !(isChild(c) && ['car', 'wagon'].includes(k));
      }
      /* Traffic: vehicles keep to the road and to the right, park at the kerb, brake for what is in front of them */
      spots() {
        // kerbside places beside the four roads, with the way a parked vehicle faces
        if (this._spots) return this._spots;
        const L = [],
          add = (x, y, f) => {
            if (this.s.tiles[y * N + x] === 0) L.push({ x, y, f });
          };
        for (const k of [2, 5, 8, 17, 20, 23]) {
          add(k, 14, Math.PI / 2);
          add(k, 11, -Math.PI / 2);
          add(11, k, 0);
          add(14, k, Math.PI);
        }
        return (this._spots = L);
      }
      freeSpot(x, y, r, far) {
        // the nearest free place to park
        let best = null,
          bd = 1e9;
        for (const q of this.spots()) {
          if (
            !this.open(q.y * N + q.x) ||
            (this.s.rides || []).some(
              k => k !== r && ((!k.rider && Math.hypot(k.x - q.x, k.y - q.y) < 1.6) || k.bay === q.y * N + q.x)
            )
          )
            continue;
          const d = Math.abs(q.x - x) + Math.abs(q.y - y);
          if (far && d < far) continue;
          if (d < bd) {
            bd = d;
            best = q;
          }
        }
        return best;
      }
      drive(from, to) {
        // cheapest way by road: right-hand lanes, few turns, off the road only at the ends
        const T = this.s.tiles,
          DX = [1, 0, -1, 0],
          DY = [0, 1, 0, -1],
          best = new Float64Array(N * N * 4).fill(1e9),
          prev = new Int32Array(N * N * 4).fill(-1),
          heap = [],
          push = (c, k) => {
            let i = heap.push([c, k]) - 1;
            while (i) {
              const p = (i - 1) >> 1;
              if (heap[p][0] <= heap[i][0]) break;
              [heap[p], heap[i]] = [heap[i], heap[p]];
              i = p;
            }
          },
          pop = () => {
            const top = heap[0],
              l = heap.pop();
            if (heap.length) {
              heap[0] = l;
              let i = 0;
              for (;;) {
                let m = i;
                for (const q of [2 * i + 1, 2 * i + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q;
                if (m === i) break;
                [heap[m], heap[i]] = [heap[i], heap[m]];
                i = m;
              }
            }
            return top;
          };
        if (from === to) return [];
        for (let d = 0; d < 4; d++) {
          best[from * 4 + d] = 0;
          push(0, from * 4 + d);
        }
        while (heap.length) {
          const [c, k] = pop(),
            i = k >> 2,
            d = k & 3;
          if (c > best[k]) continue;
          if (i === to) {
            const out = [];
            for (let q = k; q >> 2 !== from; q = prev[q]) out.push(q >> 2);
            return out.reverse();
          }
          const x = i % N,
            y = (i / N) | 0;
          for (let e = 0; e < 4; e++) {
            if ((e + 2) % 4 === d && i !== from) continue;
            const X = x + DX[e],
              Y = y + DY[e];
            if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
            const j = Y * N + X;
            if (!this.open(j)) continue;
            const road = T[j] === 1,
              square = Math.abs(X - H) < 3 && Math.abs(Y - H) < 3,
              wrong =
                road &&
                !square &&
                ((e === 0 && Y === M) || (e === 2 && Y === M + 1) || (e === 1 && X === M + 1) || (e === 3 && X === M)),
              cost =
                c +
                (road ? 1 : 40) +
                (wrong ? 3 : 0) +
                (square && X > M - 1 && X < M + 2 && Y > M - 1 && Y < M + 2 ? 0.3 : 0) +
                (e !== d ? 1.2 : 0),
              q = j * 4 + e;
            if (cost < best[q]) {
              best[q] = cost;
              prev[q] = k;
              push(cost, q);
            }
          }
        }
        return null;
      }
      mountUp(c, here, to, p, o) {
        // walk to a vehicle first when it is worth it, or when ordered to; then drive, park and walk the last steps
        const s = this.s,
          by = o.by,
          hit = o.act === 'runover';
        if (!s.rides?.length || (!c.ride && !by && (p.length < 8 || o.to || o.act === 'stroll' || o.act === 'patrol'))) return p;
        let best = null,
          bl = 1e9;
        const X = to % N,
          Y = (to / N) | 0;
        const plan = (r, from) => {
          if (hit) return { way: this.path(from, to), walk: [] };
          const bay =
            o.act === 'hijack'
              ? this.freeSpot(from % N, (from / N) | 0, r, 9)
              : this.freeSpot(o.tour ? from % N : X, o.tour ? (from / N) | 0 : Y, r);
          if (!bay) return null;
          const at = bay.y * N + bay.x,
            legs = o.tour && o.act !== 'hijack' ? this.tour(from) : [],
            way = legs.concat(this.drive(legs.length ? legs[legs.length - 1] : from, at) || []),
            walk = o.tour ? [] : this.path(at, to);
          return way.length && walk && way[way.length - 1] === at ? { way, walk, at, face: bay.f } : null;
        };
        if (c.ride) {
          const r = s.rides.find(r => r.id === c.ride),
            q = r && plan(r, here);
          if (!q || !q.way) return p;
          if (q.at != null) {
            c.act.park = { at: q.at, face: q.face };
            r.bay = q.at;
          }
          return [...q.way, ...q.walk];
        }
        for (const r of s.rides) {
          if (
            (r.rider && !(by && o.take)) ||
            (by && by !== r.kind && by !== r.id) ||
            !this.canRide(c, r.kind) ||
            (!this.may(c, r) && !o.steal && !(by && c.order?.forced)) ||
            (!by && r.kind === 'car' && this.illegal(c, 'drive'))
          )
            continue;
          let i = Math.round(r.y) * N + Math.round(r.x);
          if (!this.open(i)) {
            i = this.freeNear(i);
            if (!r.rider) {
              r.x = i % N;
              r.y = (i / N) | 0;
            }
          }
          if (!by && Math.abs(r.x - c.x) + Math.abs(r.y - c.y) > 8) continue;
          const a = this.path(here, i),
            q = a && plan(r, i);
          if (!q || !q.way || !q.way.length) continue;
          const cost = a.length + q.way.length / RIDES[r.kind].road + q.walk.length + 1.5 + (this.may(c, r) ? 0 : 9);
          if (cost < bl) {
            bl = cost;
            best = [r, i, a, q];
          }
        }
        if (!best || (!by && bl > p.length * 0.9)) return p;
        const [r, i, a, q] = best;
        if (q.at != null) c.act.park = { at: q.at, face: q.face, ride: r.id };
        c.act.mount = { id: r.id, at: i };
        if (!a.length) this.mount(c);
        return [...a, ...q.way, ...q.walk];
      }
      tour(from) {
        let out = [],
          at = from;
        for (const [x, y] of [
          [M + 1, 3],
          [M, M - 3],
          [N - 4, M + 1],
          [M + 4, M],
          [M, N - 4],
          [M + 1, M + 4],
          [3, M],
          [M - 3, M + 1]
        ]) {
          const i = y * N + x,
            p = this.open(i) && this.drive(at, i);
          if (p) {
            out = out.concat(p);
            at = i;
          }
        }
        return out;
      }
      driveAlong(c, a, top) {
        // no dodging behind the wheel: keep the lane, brake, wait, honk
        const s = this.s,
          r = s.rides.find(r => r.id === c.ride),
          hit = a.act === 'runover',
          wide = r.kind === 'bike' ? 0.3 : 0.5,
          i0 = c.path[0];
        if (i0 == null) return;
        const dx0 = (i0 % N) - c.x,
          dy0 = ((i0 / N) | 0) - c.y,
          d0 = Math.hypot(dx0, dy0);
        let ux = d0 > 0.05 ? dx0 / d0 : r.ux || 0,
          uy = d0 > 0.05 ? dy0 / d0 : r.uy || 0;
        r.ux = ux;
        r.uy = uy;
        let run = d0;
        for (let n = 1, X = i0 % N, Y = (i0 / N) | 0; n < c.path.length && n < 4; n++) {
          const x = c.path[n] % N,
            y = (c.path[n] / N) | 0;
          if ((x - X) * ux + (y - Y) * uy < 0.7) break;
          run++;
          X = x;
          Y = y;
        } // only what stands before the next turn is in the way
        let room = 9,
          who = null,
          truck = null;
        if (!hit) {
          for (const q of s.cits) {
            if (q === c || q.ride || !this.solid(q) || q.act?.wet) continue;
            const rx = q.x - c.x,
              ry = q.y - c.y,
              f = rx * ux + ry * uy,
              l = Math.abs(rx * uy - ry * ux);
            if (f > -0.1 && f < Math.min(3, run + 0.7) && l < wide && f - 1.05 < room) {
              room = f - 1.05;
              who = q;
              truck = null;
            }
          }
          for (const k of s.rides) {
            if (k === r) continue;
            const rx = k.x - c.x,
              ry = k.y - c.y,
              f = rx * ux + ry * uy,
              l = Math.abs(rx * uy - ry * ux),
              kc = k.rider && this.c(k.rider);
            if (!kc && k.bay == null && !(Math.round(k.x) !== c.path[c.path.length - 1] % N)) continue;
            if (f > 0.05 && f < Math.min(3.6, run + 0.9) && l < 0.62) {
              if (kc) {
                const h = (k.ux || 0) * ux + (k.uy || 0) * uy;
                if (h < 0.5 && (l > 0.4 || c.id < kc.id)) continue;
              }
              /* meeting or crossing: one of the two gives way */ if (f - 2 < room) {
                room = f - 2;
                truck = k;
                who = null;
              }
            }
          }
        }
        const turn =
            c.path.length > 1 &&
            d0 < 1.2 &&
            ((c.path[1] % N) - (i0 % N)) * ux + (((c.path[1] / N) | 0) - ((i0 / N) | 0)) * uy < 0.5,
          k0 = a.park ? c.path.indexOf(a.park.at) : -1,
          left = d0 + (k0 >= 0 ? k0 : c.path.length - 1),
          ease = hit ? 9 : 0.13 + Math.max(0, left - 0.3) * 0.17,
          want = Math.min(top * (turn ? 0.55 : 1), Math.max(0, room), ease); // slow down well before the parking place
        r.spd = want < (r.spd || 0) ? want : Math.min(want, (r.spd || 0) + 0.3);
        if (r.spd < 0.03) {
          r.spd = 0;
          c.stuck = (c.stuck || 0) + 1;
          if (a.park && c.stuck > 1 && Math.hypot((a.park.at % N) - c.x, ((a.park.at / N) | 0) - c.y) < 1.3) {
            const k = c.path.indexOf(a.park.at);
            if (k >= 0) c.path.splice(0, k + 1);
            const b = a.park;
            a.park = null;
            this.park(c);
            r.x = b.at % N;
            r.y = (b.at / N) | 0;
            r.face = b.face;
            c.stuck = 0;
            return;
          }
          if (who && c.stuck > 1) {
            const sx = -uy,
              sy = ux,
              g = (who.x - c.x) * sx + (who.y - c.y) * sy >= 0 ? 1 : -1,
              off = Math.abs((who.x - c.x) * sx + (who.y - c.y) * sy),
              f = (who.x - c.x) * ux + (who.y - c.y) * uy,
              fits = k => this.open(Math.round(c.y + uy * f + sy * k * 0.75) * N + Math.round(c.x + ux * f + sx * k * 0.75)),
              k = fits(g) ? g : fits(-g) ? -g : 0;
            if (k) {
              who.x += sx * k * 0.26;
              who.y += sy * k * 0.26;
            } else if (this.open(Math.round(who.y + uy * 0.4) * N + Math.round(who.x + ux * 0.4))) {
              who.x += ux * 0.26;
              who.y += uy * 0.26;
            }
            if (c.stuck === 8) r.honk = s.t;
          }
          if (c.stuck > (truck?.rider && truck.rider < c.id ? 30 : 16)) r.spd = 0.22;
          else return;
        } // someone has to go first
        let v = r.spd;
        while (v > 0.001 && c.path?.length) {
          const i = c.path[0],
            X = i % N,
            Y = (i / N) | 0;
          if (!this.walk(i)) {
            c.path = null;
            return;
          }
          const dx = X - c.x,
            dy = Y - c.y,
            d = Math.hypot(dx, dy);
          if (d <= v) {
            c.x = X;
            c.y = Y;
            v -= d;
            c.path.shift();
            c.stuck = 0;
            if (a.park && a.park.at === i && !c.path.includes(i)) {
              r.face = a.park.face;
              a.park = null;
              this.park(c);
              return;
            }
          } else {
            c.x += (dx / d) * v;
            c.y += (dy / d) * v;
            v = 0;
          }
        }
      }
      mount(c) {
        const r = this.s.rides.find(r => r.id === c.act.mount?.id);
        c.act.mount = null;
        if (!r) return;
        if (r.rider) {
          const q = this.c(r.rider);
          if ((!c.order?.forced && c.act.act !== 'hijack') || !q) return;
          this.park(q);
          q.act = null;
          q.path = null;
          this.relate(q, c, -5);
          this.remember(q, `${c.name} took ${r.name} from under me.`, 3);
        }
        if (!this.may(c, r)) this.theft(c, r);
        if (c.gone || !c.act) return;
        if (r.owner === c.id && r.holder) {
          this.log('event', `${c.name} takes back the stolen ${r.kind}.`, [c.id]);
          r.holder = null;
        }
        r.rider = c.id;
        r.bay = c.act.park?.at ?? null;
        c.ride = r.id;
        r.trips++;
        c.x = r.x;
        c.y = r.y;
        if (r.kind === 'car') this.tryLaw(c, 'drive', 'drove a car');
      }
      park(c) {
        const r = this.s.rides?.find(r => r.id === c.ride);
        c.ride = null;
        if (!r) return;
        r.rider = null;
        r.spd = 0;
        r.bay = null;
        r.left = this.s.t;
        r.x = c.x;
        r.y = c.y;
        const kb = this.spots().find(q => q.x === r.x && q.y === r.y),
          q0 = kb ? null : this.freeSpot(c.x, c.y, r);
        if (q0 && Math.abs(q0.x - c.x) + Math.abs(q0.y - c.y) < 9) {
          r.x = q0.x;
          r.y = q0.y;
          r.face = q0.f;
        } /* never left in the road: it rolls to the kerb */ else if (!kb)
          for (let k = 1; k < 60 && this.s.rides.some(q => q !== r && !q.rider && Math.hypot(q.x - r.x, q.y - r.y) < 1.4); k++) {
            const x = Math.round(c.x + Math.cos(k * 2.4) * Math.sqrt(k) * 0.6),
              y = Math.round(c.y + Math.sin(k * 2.4) * Math.sqrt(k) * 0.6);
            if (x > 0 && y > 0 && x < N && y < N && this.open(y * N + x)) {
              r.x = x;
              r.y = y;
            }
          } // leave room between parked vehicles
        if (c.act) c.act.haul = r.kind === 'wagon';
        c.needs.status = clamp(c.needs.status + (r.kind === 'car' ? 6 : 3));
      }
      pace(c) {
        const r = c.ride && this.s.rides.find(r => r.id === c.ride);
        return r
          ? RIDES[r.kind][this.s.tiles[Math.round(c.y) * N + Math.round(c.x)] === 1 ? 'road' : 'off']
          : this.P.movement.pace;
      }
      stepRides() {
        const s = this.s;
        if (s.t % DAY === 36)
          for (const r of s.rides || [])
            if (!r.rider && !this.spots().some(q => q.x === r.x && q.y === r.y)) {
              const q = this.freeSpot(r.x, r.y, r);
              if (q) {
                r.x = q.x;
                r.y = q.y;
                r.face = q.f;
              }
            } // abandoned vehicles are tidied away at three in the morning
        for (const r of s.rides || [])
          if (r.rider) {
            const c = this.c(r.rider);
            if (!c || c.ride !== r.id || c.carry) {
              r.rider = null;
              r.bay = null;
              r.spd = 0;
              if (c) c.ride = null;
            } else {
              r.x = c.x;
              r.y = c.y;
              if (r.kind === 'car' && c.act?.phase === 'go' && c.act.act !== 'runover' && s.t - (r.bump || 0) > 60)
                for (const q of s.cits)
                  if (
                    q !== c &&
                    !spared(q) &&
                    !q.ride &&
                    !q.carry &&
                    !q.act?.wet &&
                    !this.sheltered(q) &&
                    q.act?.act !== 'recline' &&
                    Math.hypot(q.x - c.x, q.y - c.y) < 0.75 &&
                    this.rnd() < 0.05
                  ) {
                    r.bump = s.t;
                    this.ram(c, q, r, true);
                    break;
                  }
              if (r.kind === 'car' && s.t % 8 === 0)
                for (const q of s.cits)
                  if (q !== c && Math.abs(q.x - r.x) + Math.abs(q.y - r.y) < 4) q.needs.rest = clamp(q.needs.rest - 1.5);
            }
          }
      }
      trialRide(card) {
        // Glitch test: the same trip in two copies of the city, on foot and by vehicle
        const T = [];
        for (const by of [null, 'new']) {
          const k = this.clone(),
            c = k.s.cits.find(c => k.canRide(c, card.type));
          if (!c) return { ok: false, error: 'Nobody here could use it.' };
          k.s.auto = 0;
          k.s.rides = [];
          const a = k.freeNear(3 * N + M),
            b = k.freeNear((N - 4) * N + M + 1);
          c.x = a % N;
          c.y = (a / N) | 0;
          c.hold = 0;
          c.health = 100;
          c.carry = null;
          c.ride = null;
          const r = by && k.addRide(card, [c.x, c.y]);
          if (!k.start(c, { act: 'go', x: b % N, y: (b / N) | 0, by: r ? r.id : null, label: '', why: '' }))
            return { ok: false, error: 'There was no way through town.' };
          let g = 0;
          while (c.act?.phase === 'go' && g++ < 400) k.tick(c, false);
          T.push(g);
        }
        return T[1] < T[0]
          ? { ok: true, speed: +(T[0] / T[1]).toFixed(1) }
          : { ok: false, error: 'It was no faster than walking.' };
      }
      /* Swimming */
      shore(c) {
        let best = null,
          bd = 1e9;
        for (let i = 0; i < N * N; i++) {
          if (!this.open(i)) continue;
          const x = i % N,
            y = (i / N) | 0;
          for (const j of [i + 1, i - 1, i + N, i - N])
            if (this.wet(j) && Math.abs((j % N) - x) < 2) {
              const d = Math.abs(x - c.x) + Math.abs(y - c.y);
              if (d < bd) {
                bd = d;
                best = i;
              }
            }
        }
        return best;
      }
      wet(i) {
        return i >= 0 && i < N * N && this.s.tiles[i] === 2 && !this.occ[i];
      }
      laps(from) {
        // out into the water and back to the same bank
        const prev = { [from]: from },
          q = [from];
        for (let h = 0; h < q.length; h++) {
          const i = q[h],
            x = i % N;
          for (const j of [x < N - 1 ? i + 1 : -1, x ? i - 1 : -1, i + N, i - N])
            if (this.wet(j) && prev[j] == null) {
              prev[j] = i;
              q.push(j);
            }
        }
        if (q.length < 2) return null;
        const far = q[Math.min(q.length - 1, 4 + this.ri(22))],
          out = [];
        for (let i = far; i !== from; i = prev[i]) out.push(i);
        return [...out.slice().reverse(), ...out.slice(1), from];
      }
    }
  );
  L.mixin(
    class {
      /* Skating and swimming */
      waterChoices(c, push, X) {
        const s = this.s;
        const { W, trait } = X;
        if (s.sky.iced && !this.night && c.body !== 'bird' && !c.expecting && !c.did.skate && this.sky !== 'storm') {
          const i = this.shore(c);
          if (i != null)
            push({
              act: 'skate',
              x: i % N,
              y: (i / N) | 0,
              score:
                13 +
                W.meaning * 15 +
                W.belonging * 5 +
                (isChild(c) ? 8 : 0) +
                (trait('brave') || trait('curious') ? 3 : 0) -
                (Math.abs((i % N) - c.x) + Math.abs(((i / N) | 0) - c.y)) * 0.3,
              label: `Skate on the ${this.waterName}`,
              why: 'The ice is thick enough'
            });
        }
        if (
          !s.sky.iced &&
          !this.night &&
          c.body !== 'bird' &&
          s.card.climate !== 'volcanic' &&
          !c.did.swim &&
          s.tiles.includes(2)
        ) {
          const cold = this.temp < 8,
            hot = this.temp > 27;
          if (!cold || ((trait('brave') || trait('curious')) && this.rnd() < 0.04)) {
            const i = this.shore(c);
            if (i != null)
              push({
                act: 'swim',
                x: i % N,
                y: (i / N) | 0,
                score:
                  7 +
                  W.meaning * 15 +
                  W.rest * 6 +
                  (hot ? 12 : 0) +
                  (cold ? 6 : 0) -
                  (Math.abs((i % N) - c.x) + Math.abs(((i / N) | 0) - c.y)) * 0.3,
                label: 'Go for a swim',
                why: hot ? 'It is far too hot' : cold ? 'Someone has to try it' : 'The water looks good'
              });
          }
        }
      }
      swam(c, a, k, X) {
        const { add } = X;

        const cold = this.temp < 8;
        add('meaning', 16);
        add('rest', cold ? -8 : 10);
        if (cold) {
          add('safety', -12);
          add('status', 14);
        }
        const w = this.witness(c);
        this.remember(c, cold ? 'I swam in water so cold I could not speak.' : 'I went for a swim.', 2);
        if (cold && w) this.remember(w, `${c.name} swam in the freezing water.`, 2);
        if (cold || c.mode !== 'watch')
          this.log(
            'event',
            `${c.name} ${cold ? 'comes out of the freezing water, shaking and proud' : 'comes back from a swim'}.`,
            [c.id]
          );
        this.tryLaw(c, 'swim', 'went swimming');
      }
      skated(c, a, k, X) {
        const { add } = X;

        add('meaning', 15);
        add('belonging', 4);
        add('rest', -4);
        this.remember(c, `I went skating on the ${this.waterName}.`, 2);
        if (c.mode !== 'watch') this.log('event', `${c.name} comes back from skating.`, [c.id]);
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
