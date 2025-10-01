import {
    NumberRange,
    NumericAxis,
    SciChartSurface,
    XyDataSeries,
    FastLineRenderableSeries,
} from "scichart";
import { Can, Dbc } from "candied";
import rawDbc_main from "@dbc/main_dbc.dbc?raw";
import rawDbc_inverter from "@dbc/inverter_dbc.dbc?raw";
import rawDbc_sensor from "@dbc/sensor_dbc.dbc?raw";

export const createChart = async (divElementId: string | HTMLDivElement) => {
    console.log("SciChartSurface.create");
    const { sciChartSurface, wasmContext } = await SciChartSurface.create(
        divElementId
    );

    const dbc_main = new Dbc();
    const CANdata_main = dbc_main.load(rawDbc_main);
    const can_main = new Can();
    can_main.database = CANdata_main;

    const dbc_inverter = new Dbc();
    const CANdata_inverter = dbc_inverter.load(rawDbc_inverter);
    const can_inverter = new Can();
    can_inverter.database = CANdata_inverter;

    const dbc_sensor = new Dbc();
    const CANdata_sensor = dbc_sensor.load(rawDbc_sensor);
    const can_sensor = new Can();
    can_sensor.database = CANdata_sensor;

    // Create an X,Y Axis and add to the chart
    const xAxis = new NumericAxis(wasmContext);
    const yAxis = new NumericAxis(wasmContext);

    sciChartSurface.xAxes.add(xAxis);
    sciChartSurface.yAxes.add(yAxis);

    yAxis.visibleRange = new NumberRange(0, 20000);
    xAxis.visibleRange = new NumberRange(0, 5);
    // Create a DataSeries to hold feedbackVelocity points
    const dataSeries = new XyDataSeries(wasmContext, {
        dataSeriesName: "Feedback Velocity",
    });

    // Create a line series and add it to the chart
    const lineSeries = new FastLineRenderableSeries(wasmContext, {
        dataSeries,
        stroke: "steelblue",
        strokeThickness: 2,
    });
    sciChartSurface.renderableSeries.add(lineSeries);

    // Open websocket
    const ws = new WebSocket("ws://" + window.location.hostname + ":8000");
    ws.binaryType = "arraybuffer";

    ws.onopen = () => {
        console.log("WebSocket Client Connected");
    };

    ws.onmessage = (raw_message) => {
        const buffer = new Uint8Array(raw_message.data);
        // take the first 11 bytes of header, 1 byte bus id, 2 byte message id, 8 byte timestamp
        const header = buffer.slice(0, 11);
        const busId = header[0];
        const messageId = new DataView(header.buffer).getUint16(1, true);
        const timestamp = new DataView(header.buffer).getBigUint64(3, true); // little-endian

        let decodedCAN;

        // The rest is CAN data
        const canData = Array.from(buffer.slice(11));

        const canFrame_main = can_main.createFrame(messageId, canData);
        const decodedCAN_main = can_main.decode(canFrame_main);
        if (decodedCAN_main !== undefined) {
            decodedCAN = decodedCAN_main;
        }

        if (decodedCAN === undefined) {
            const canFrame_inverter = can_inverter.createFrame(
                messageId,
                canData
            );
            const decodedCAN_inverter = can_inverter.decode(canFrame_inverter);
            if (decodedCAN_inverter !== undefined) {
                decodedCAN = decodedCAN_inverter;
            }
        }

        if (decodedCAN === undefined) {
            const canFrame_sensor = can_sensor.createFrame(messageId, canData);
            const decodedCAN_sensor = can_sensor.decode(canFrame_sensor);
            if (decodedCAN_sensor !== undefined) {
                decodedCAN = decodedCAN_sensor;
            }
        }

        if (decodedCAN === undefined) {
            console.log(`Unknown message ID: ${messageId}`);
        }
        // const message = RLStatus.decode(buffer);

        if (decodedCAN === undefined) {
            console.error(
                "sent CAN message with unknown ID(" + messageId + ")"
            );
            return;
        }

        if (decodedCAN.name == "FL_AMK_Actual_2") {
            console.log(decodedCAN);
            const yValue = decodedCAN.boundSignals.get("FL_TempMotor")?.value;
            if (yValue === undefined) {
                console.error(
                    "signal FL_TempMotor not found in message FL_AMK_Actual_2"
                );
                return;
            }
            const xValueInt = Number(timestamp / 1_000_000n);
            const xValue = Number(timestamp % 1_000_000n) / 1_000_000 + xValueInt;
            dataSeries.append(xValue, yValue);
            const xRange = xAxis.visibleRange.diff;
            console.log(yValue);
            if (xValue > xRange) {
                xAxis.visibleRange = new NumberRange(xValue - xRange, xValue);
            }
        }
    };

    console.log("Chart created");

    return { sciChartSurface, lineSeries };
};
