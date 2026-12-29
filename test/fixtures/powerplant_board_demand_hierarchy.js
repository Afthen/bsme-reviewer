/**
 * Exact feeder and substation peak-demand values transcribed from the course board.
 */
export const BOARD_DEMAND_HIERARCHY = Object.freeze({
    id: "power_station",
    name: "Central Power Station",
    peakLoad: 12000,
    children: Object.freeze([
        Object.freeze({
            id: "substation_a",
            name: "Substation A",
            peakLoad: 6000,
            children: Object.freeze([
                Object.freeze({ id: "feeder_a1", name: "Feeder A-1", peakLoad: 1700 }),
                Object.freeze({ id: "feeder_a2", name: "Feeder A-2", peakLoad: 1800 }),
                Object.freeze({ id: "feeder_a3", name: "Feeder A-3", peakLoad: 2800 }),
                Object.freeze({ id: "feeder_a4", name: "Feeder A-4", peakLoad: 600 })
            ])
        }),
        Object.freeze({
            id: "substation_b",
            name: "Substation B",
            peakLoad: 9000,
            children: Object.freeze([
                Object.freeze({ id: "feeder_b1", name: "Feeder B-1", peakLoad: 620 }),
                Object.freeze({ id: "feeder_b2", name: "Feeder B-2", peakLoad: 1500 }),
                Object.freeze({ id: "feeder_b3", name: "Feeder B-3", peakLoad: 1000 }),
                Object.freeze({ id: "feeder_b4", name: "Feeder B-4", peakLoad: 2900 }),
                Object.freeze({ id: "feeder_b5", name: "Feeder B-5", peakLoad: 2200 }),
                Object.freeze({ id: "feeder_b6", name: "Feeder B-6", peakLoad: 3000 })
            ])
        })
    ])
});
