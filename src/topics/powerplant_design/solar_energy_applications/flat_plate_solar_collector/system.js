/**
 * Independent SI ground truth for a synthetic illustrative collector/radiation model.
 * None of the collector geometry, operating conditions, or opaque-plate inputs below
 * is an authenticated lecture example or a measured performance record. The
 * alpha_s/epsilon_s pair is only black-chrome-like illustrative data; its original
 * primary-source row is not authenticated. Water c_p is held constant at 4180 J/(kg·K)
 * as an educational approximation, not a temperature-dependent water-property model.
 * Temperatures are stored as absolute Kelvin values; SI/US projection occurs only at
 * the representation boundary. Fourth-power radiation always uses absolute temperature.
 */
import { FLAT_PLATE_SOLAR_VARS_DB } from "@topics/powerplant_design/solar_energy_applications/flat_plate_solar_collector/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createFlatPlateSolarSystem({ sys = "SI" } = {}) {
    // Synthetic educational assumptions; preserve these values as an illustrative fixture.
    const tau_g = 0.90;
    const alpha_abs = 0.95;
    const A_c = 4;
    const G = 800;
    const U_L = 4.5;
    const T_c = 330.15;
    const T_a = 298.15;
    const Q_abs = tau_g * alpha_abs * A_c * G;
    const Q_loss = U_L * A_c * (T_c - T_a);
    const Q_useful = Q_abs - Q_loss;
    const m_dot = 0.1;
    const c_p = 4180; // Constant-c_p approximation for liquid water.
    const T_w_in = 298.15;
    const T_w_out = T_w_in + Q_useful / (m_dot * c_p);
    const eta_c = Q_useful / (A_c * G);
    // Illustrative black-chrome-like pair, not an authenticated primary-source row.
    const alpha_s = 0.87;
    const epsilon_s = 0.09;
    const G_s = 720;
    const T_s = 343.15;
    const T_sky = 288.15;
    const T_air = 298.15;
    const h = 10;
    const sigma = 5.67e-8;
    const q_gain = alpha_s * G_s;
    const q_rad = epsilon_s * sigma * (T_s ** 4 - T_sky ** 4);
    const q_conv = h * (T_s - T_air);
    const q_loss_surface = q_rad + q_conv;
    const q_net = q_gain - q_loss_surface;
    // Synthetic opaque-plate irradiation/emission fixture, not measured material data.
    const E_plate = 9000;
    const T_plate = 700;
    const E_B = sigma * T_plate ** 4;
    const epsilon_plate = E_plate / E_B;
    const G_incident = 2500;
    const G_reflected = 800;
    const rho_plate = G_reflected / G_incident;
    const tau_plate = 0;
    const alpha_plate = 1 - rho_plate;
    const values = {
        tau_g, alpha_abs, A_c, G, U_L, T_c, T_a, Q_abs, Q_loss, Q_useful,
        m_dot, c_p, T_w_in, T_w_out, eta_c,
        alpha_s, epsilon_s, G_s, T_s, T_sky, T_air, h, sigma,
        q_gain, q_rad, q_conv, q_loss_surface, q_net,
        E_plate, E_B, T_plate, epsilon_plate, G_incident, G_reflected,
        rho_plate, tau_plate, alpha_plate
    };
    const usUnits = {
        A_c: "ft^2",
        G: "Btu/(h*ft^2)",
        U_L: "Btu/(h*ft^2*Δ°R)",
        T_c: "°R",
        T_a: "°R",
        Q_abs: "Btu/h",
        Q_loss: "Btu/h",
        Q_useful: "Btu/h",
        m_dot: "lb_m/h",
        c_p: "Btu/(lb_m*Δ°R)",
        T_w_in: "°R",
        T_w_out: "°R",
        G_s: "Btu/(h*ft^2)",
        T_s: "°R",
        T_sky: "°R",
        T_air: "°R",
        h: "Btu/(h*ft^2*Δ°R)",
        q_gain: "Btu/(h*ft^2)",
        q_rad: "Btu/(h*ft^2)",
        q_conv: "Btu/(h*ft^2)",
        q_loss_surface: "Btu/(h*ft^2)",
        q_net: "Btu/(h*ft^2)",
        E_plate: "Btu/(h*ft^2)",
        E_B: "Btu/(h*ft^2)",
        T_plate: "°R",
        G_incident: "Btu/(h*ft^2)",
        G_reflected: "Btu/(h*ft^2)"
    };
    return projectTopicSystem(FLAT_PLATE_SOLAR_VARS_DB, values, sys, usUnits);
}
