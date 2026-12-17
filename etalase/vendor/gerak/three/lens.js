import { Euler, Quaternion, Vector3 } from "three";
import { degreesOf, EULER_ORDER_3D } from "../moves/math/space3d.js";
/** Reads `camera`'s world pose, effective vertical FOV and aspect as a `Lens3d` for `project3d`. */
export function lensOf(camera) {
    camera.updateWorldMatrix(true, false);
    const position = new Vector3();
    const quaternion = new Quaternion();
    camera.getWorldPosition(position);
    camera.getWorldQuaternion(quaternion);
    const euler = new Euler().setFromQuaternion(quaternion, EULER_ORDER_3D);
    return {
        x: position.x,
        y: position.y,
        z: position.z,
        rotate: degreesOf(euler.z),
        rotateX: degreesOf(euler.x),
        rotateY: degreesOf(euler.y),
        fov: camera.getEffectiveFOV(),
        aspect: camera.aspect,
    };
}
