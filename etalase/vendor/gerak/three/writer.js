import { HIDDEN_OPACITY } from "../core/reader.js";
import { Box3, Euler, InstancedMesh, Line, Material, Mesh, Object3D, Points, Quaternion, SkinnedMesh, Sprite, Vector3, } from "three";
import { registerReader } from "../core/index.js";
import { clamp, project3d } from "../moves/index.js";
import { EULER_ORDER_3D, radiansOf } from "../moves/math/space3d.js";
import { lensOf } from "./lens.js";
function finiteOr(value, fallback) {
    return value !== undefined && Number.isFinite(value) ? value : fallback;
}
/** The canvas-px rect of a world box's corners in front of the camera, or `undefined` when none is. */
function projectedRect(box, lens, stage) {
    if (box.isEmpty())
        return undefined;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) {
                const c = project3d({ x, y, z }, lens, stage);
                if (!c.visible)
                    continue;
                minX = Math.min(minX, c.x);
                maxX = Math.max(maxX, c.x);
                minY = Math.min(minY, c.y);
                maxY = Math.max(maxY, c.y);
            }
    return minX <= maxX && minY <= maxY ? { minX, maxX, minY, maxY } : undefined;
}
/** Sets `out` to the world box of the node's own geometry, without its children; false when it draws none. */
function ownBox(node, out) {
    if (node instanceof SkinnedMesh || node instanceof InstancedMesh) {
        if (node.boundingBox === null)
            node.computeBoundingBox();
        if (node.boundingBox === null)
            return false;
        out.copy(node.boundingBox);
    }
    else if (node instanceof Mesh ||
        node instanceof Points ||
        node instanceof Line ||
        node instanceof Sprite) {
        const geometry = node.geometry;
        if (geometry.boundingBox === null)
            geometry.computeBoundingBox();
        if (geometry.boundingBox === null)
            return false;
        out.copy(geometry.boundingBox);
    }
    else
        return false;
    out.applyMatrix4(node.matrixWorld);
    return !out.isEmpty();
}
function disposeRecord(record) {
    for (const entry of record.entries)
        entry.clone.dispose();
}
function isReplaced(mesh, record) {
    if (mesh.material !== record.assigned)
        return true;
    if (Array.isArray(record.assigned) && Array.isArray(mesh.material)) {
        if (mesh.material.length !== record.entries.length)
            return true;
        const current = mesh.material;
        if (record.entries.some((entry, i) => current[i] !== entry.clone))
            return true;
    }
    return false;
}
function cloneOf(material) {
    return {
        clone: material.clone(),
        baseOpacity: material.opacity,
        baseTransparent: material.transparent,
    };
}
function captureMesh(mesh) {
    const current = mesh.material;
    if (Array.isArray(current)) {
        const entries = current.map(cloneOf);
        const clones = entries.map((entry) => entry.clone);
        mesh.material = clones;
        return { original: current, assigned: clones, entries };
    }
    if (current instanceof Material) {
        const entry = cloneOf(current);
        mesh.material = entry.clone;
        return { original: current, assigned: entry.clone, entries: [entry] };
    }
    return undefined;
}
function applyOpacity(record, u) {
    for (const entry of record.entries) {
        entry.clone.opacity = entry.baseOpacity * u;
        const nextTransparent = entry.baseTransparent || u < 1;
        if (entry.clone.transparent !== nextTransparent) {
            entry.clone.transparent = nextTransparent;
            entry.clone.needsUpdate = true;
        }
    }
}
function restoreOpacity(record) {
    for (const entry of record.entries) {
        entry.clone.opacity = entry.baseOpacity;
        if (entry.clone.transparent !== entry.baseTransparent) {
            entry.clone.transparent = entry.baseTransparent;
            entry.clone.needsUpdate = true;
        }
    }
}
/** Ends the writer's hide: puts back the `visible` it found, unless the page showed the object since. */
function showAgain(object, state) {
    if (!state.hidden)
        return;
    state.hidden = false;
    if (!object.visible)
        object.visible = state.foundVisible;
}
/** A writer for Three.js `Object3D`s: offsets from captured rest, clones materials for opacity,
 * removes on detach, and calls `render()` once per dirty flush. */
export function createThreeWriter(options) {
    const customNames = options.custom === undefined ? [] : Object.keys(options.custom);
    const states = new WeakMap();
    const owners = new WeakMap();
    const scratchEuler = new Euler(0, 0, 0, EULER_ORDER_3D);
    const scratchQuat = new Quaternion();
    const written = options.view !== undefined ? new Set() : undefined;
    // A read names an object `name#n` by its first write, as the DOM and canvas readers do.
    const firstWrite = new WeakMap();
    const cuts = new WeakMap();
    const places = new Map();
    let unregister;
    let writes = 0;
    let dirty = false;
    let disposed = false;
    if (options.view !== undefined && written !== undefined) {
        const { view } = options;
        const world = new Vector3();
        const box = new Box3();
        const scratchBox = new Box3();
        unregister = registerReader((names) => {
            const wanted = new Set(names);
            const out = {};
            const rect = view.canvas.getBoundingClientRect();
            const hasSize = rect.width > 0 && rect.height > 0;
            const lens = hasSize ? lensOf(view.camera) : undefined;
            for (const object of written) {
                if (object.name === "" || !wanted.has(object.name))
                    continue;
                const key = `${object.name}#${firstWrite.get(object) ?? 0}`;
                const state = states.get(object);
                const opacity = state?.opacity ?? 1;
                const pose = { ...state?.pose };
                const surface = view.canvas;
                const cutCount = cuts.get(object) ?? 0;
                if (!hasSize || lens === undefined) {
                    out[key] = {
                        x: 0,
                        y: 0,
                        width: 0,
                        height: 0,
                        opacity,
                        hidden: true,
                        pose,
                        surface,
                        cuts: cutCount,
                    };
                    continue;
                }
                let chainHidden = false;
                for (let node = object; node !== null; node = node.parent) {
                    if (!node.visible) {
                        chainHidden = true;
                        break;
                    }
                }
                object.updateWorldMatrix(true, true);
                object.getWorldPosition(world);
                const stage = { width: rect.width, height: rect.height };
                const p = project3d({ x: world.x, y: world.y, z: world.z }, lens, stage);
                const whole = projectedRect(box.setFromObject(object), lens, stage);
                box.makeEmpty();
                if (!chainHidden)
                    object.traverseVisible((node) => {
                        if (ownBox(node, scratchBox))
                            box.union(scratchBox);
                    });
                const drawn = projectedRect(box, lens, stage);
                const shows = state?.shows ?? true;
                const inView = whole !== undefined &&
                    rect.left + whole.minX < Math.min(rect.right, window.innerWidth) &&
                    rect.left + whole.maxX > Math.max(rect.left, 0) &&
                    rect.top + whole.minY < Math.min(rect.bottom, window.innerHeight) &&
                    rect.top + whole.maxY > Math.max(rect.top, 0);
                const differs = shows && chainHidden && inView ? "visible is false on it or an ancestor" : undefined;
                const centre = drawn === undefined
                    ? { x: p.x, y: p.y }
                    : { x: (drawn.minX + drawn.maxX) / 2, y: (drawn.minY + drawn.maxY) / 2 };
                out[key] = {
                    x: rect.left + centre.x,
                    y: rect.top + centre.y,
                    width: drawn === undefined ? 0 : drawn.maxX - drawn.minX,
                    height: drawn === undefined ? 0 : drawn.maxY - drawn.minY,
                    opacity,
                    hidden: chainHidden || drawn === undefined || !p.visible || opacity < HIDDEN_OPACITY,
                    pose,
                    surface,
                    cuts: cutCount,
                    ...(differs === undefined ? {} : { differs }),
                };
            }
            return out;
        });
    }
    const collectMeshes = (root, out) => {
        const visit = (node) => {
            if (node !== root && states.has(node))
                return;
            if (node instanceof Mesh)
                out.push(node);
            for (const child of node.children)
                visit(child);
        };
        visit(root);
    };
    /** Gives a mesh back from the object that faded it: its own material returns and the clone goes. */
    const release = (mesh) => {
        const owner = owners.get(mesh);
        owners.delete(mesh);
        const record = owner?.meshes.get(mesh);
        if (owner === undefined || record === undefined)
            return;
        if (!isReplaced(mesh, record))
            mesh.material = record.original;
        disposeRecord(record);
        owner.meshes.delete(mesh);
    };
    const insertAt = (parent, child, index) => {
        parent.add(child);
        const end = parent.children.length - 1;
        if (index >= 0 && index < end) {
            parent.children.splice(end, 1);
            parent.children.splice(index, 0, child);
        }
    };
    return {
        write: (object, pose) => {
            if (disposed)
                throw new Error("gerak: write after dispose");
            const placeholder = places.get(object);
            if (placeholder !== undefined) {
                places.delete(object);
                if (placeholder.parent !== null) {
                    const parent = placeholder.parent;
                    const index = parent.children.indexOf(placeholder);
                    placeholder.removeFromParent();
                    insertAt(parent, object, index);
                }
            }
            const { custom } = options;
            let state = states.get(object);
            if (state === undefined) {
                state = {
                    position: object.position.clone(),
                    quaternion: object.quaternion.clone(),
                    scale: object.scale.clone(),
                    meshes: new Map(),
                    customs: new Map(),
                    shows: true,
                    hidden: false,
                    foundVisible: true,
                    opacity: 1,
                    pose: {},
                };
                states.set(object, state);
                const own = [];
                collectMeshes(object, own);
                for (const mesh of own)
                    release(mesh);
            }
            state.pose = { ...pose };
            if (customNames.some((name) => Object.hasOwn(pose, name))) {
                pose = { ...pose };
                for (const name of customNames)
                    delete pose[name];
            }
            state.shows = pose.opacity === undefined || pose.opacity > 0;
            const x = finiteOr(pose.x, 0);
            const y = finiteOr(pose.y, 0);
            const z = finiteOr(pose.z, 0);
            object.position.set(state.position.x + x, state.position.y + y, state.position.z + z);
            const rx = radiansOf(pose.rotateX ?? 0);
            const ry = radiansOf(pose.rotateY ?? 0);
            const rz = radiansOf(pose.rotate ?? 0);
            if (rx === 0 && ry === 0 && rz === 0) {
                object.quaternion.copy(state.quaternion);
            }
            else {
                scratchEuler.set(rx, ry, rz, EULER_ORDER_3D);
                scratchQuat.setFromEuler(scratchEuler);
                object.quaternion.copy(state.quaternion).multiply(scratchQuat);
            }
            const s = finiteOr(pose.scale, 1);
            const sx = finiteOr(pose.scaleX, 1);
            const sy = finiteOr(pose.scaleY, 1);
            const sz = finiteOr(pose.scaleZ, 1);
            object.scale.set(state.scale.x * s * sx, state.scale.y * s * sy, state.scale.z * s * sz);
            const opacity = pose.opacity;
            if (opacity !== undefined && Number.isFinite(opacity)) {
                const u = clamp(opacity, 0, 1);
                state.opacity = u;
                const meshes = [];
                collectMeshes(object, meshes);
                for (const mesh of meshes) {
                    let record = state.meshes.get(mesh);
                    if (record !== undefined && isReplaced(mesh, record)) {
                        release(mesh);
                        record = undefined;
                    }
                    if (record === undefined) {
                        record = captureMesh(mesh);
                        if (record !== undefined) {
                            state.meshes.set(mesh, record);
                            owners.set(mesh, state);
                        }
                    }
                    if (record !== undefined)
                        applyOpacity(record, u);
                }
                if (u === 0) {
                    if (!state.hidden) {
                        state.foundVisible = object.visible;
                        state.hidden = true;
                        object.visible = false;
                    }
                }
                else
                    showAgain(object, state);
            }
            else {
                state.opacity = 1;
                for (const [mesh, record] of state.meshes) {
                    if (isReplaced(mesh, record)) {
                        release(mesh);
                    }
                    else {
                        restoreOpacity(record);
                    }
                }
                showAgain(object, state);
            }
            if (custom !== undefined) {
                for (const name of customNames) {
                    const fn = custom[name];
                    if (fn === undefined)
                        continue;
                    const value = state.pose[name];
                    const record = state.customs.get(name);
                    if (value === undefined) {
                        if (record !== undefined && record.carried) {
                            fn(object, record.first);
                            record.carried = false;
                            record.last = record.first;
                        }
                    }
                    else if (Number.isFinite(value)) {
                        if (record === undefined) {
                            fn(object, value);
                            state.customs.set(name, { first: value, last: value, carried: true });
                        }
                        else {
                            if (record.last !== value)
                                fn(object, value);
                            record.carried = true;
                            record.last = value;
                        }
                    }
                }
            }
            if (written !== undefined) {
                written.add(object);
                if (!firstWrite.has(object))
                    firstWrite.set(object, (writes += 1));
            }
            dirty = true;
        },
        cut: (object) => {
            if (disposed)
                return;
            cuts.set(object, (cuts.get(object) ?? 0) + 1);
        },
        detach: (object, detachOptions) => {
            if (disposed)
                return;
            if (detachOptions?.keep) {
                if (places.has(object))
                    return;
                if (written !== undefined)
                    written.delete(object);
                if (object.parent !== null) {
                    const parent = object.parent;
                    const index = parent.children.indexOf(object);
                    object.removeFromParent();
                    const placeholder = new Object3D();
                    insertAt(parent, placeholder, index);
                    places.set(object, placeholder);
                }
                dirty = true;
                return;
            }
            const placeholder = places.get(object);
            if (placeholder !== undefined) {
                placeholder.removeFromParent();
                places.delete(object);
            }
            if (written !== undefined)
                written.delete(object);
            const state = states.get(object);
            if (state !== undefined) {
                showAgain(object, state);
                for (const mesh of [...state.meshes.keys()])
                    release(mesh);
                states.delete(object);
            }
            object.removeFromParent();
            dirty = true;
        },
        flush: () => {
            if (disposed || !dirty)
                return;
            dirty = false;
            options.render();
        },
        dispose: () => {
            if (disposed)
                return;
            for (const [object, placeholder] of places) {
                placeholder.removeFromParent();
                const state = states.get(object);
                if (state !== undefined) {
                    showAgain(object, state);
                    for (const mesh of [...state.meshes.keys()])
                        release(mesh);
                    states.delete(object);
                }
            }
            places.clear();
            unregister?.();
            written?.clear();
            disposed = true;
        },
    };
}
