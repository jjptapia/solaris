// Global variable to store the diff value
let diff = 7;

// Switch Config
let CONFIG = {
toggleTimeout: 5,
inputId: 0,
switchId: 0,
scanInterval: 30000,
voltmeterID: 100,
};

// Input detach
Shelly.call("Switch.SetConfig", {
id: CONFIG.switchId,
config: {
    in_mode: "detached",
},
});

// Function to publish temperature to MQTT
function publishTemperature(tempOUT, tempINT, pump, diff) {
if (tempOUT !== null && tempINT !== null && pump !== null) {
    // Create the JSON object
    let json = {
    "sensorID": "solshelly-jj",
    "inside": tempINT, 
    "outside": tempOUT, 
    "pump": pump,
    "diff": diff // Calculate diff directly
    };

    // Convert the JSON object to a string
    let jsonString = JSON.stringify(json);

    // Publish the JSON string to the MQTT topic
    MQTT.publish('ivanlab/solaris/S/2', jsonString, 0, false);
    print(jsonString);
}
}

// Function to handle MQTT messages
function handleMqttMessage(topic, message) {
// Parse the message as JSON
let data = JSON.parse(message);

// Update the 'diff' variable if the message contains a 'diff' field
if (data.hasOwnProperty('diff')) {
    diff = data.diff;
    print("Received diff: " + diff);
}
}

// Function to activate the relay output
function activateRelay(pump) {
if (pump === "on") {
    // Assuming Shelly 1 has a relay at index 0
    let swParams = {
        id: CONFIG.switchId,
        on: true,
    }
    Shelly.call("Switch.Set", swParams)
} else {
    let swParams = {
        id: CONFIG.switchId,    
        on: false,
    }
    Shelly.call("Switch.Set", swParams)
}
}

// Subscribe to the MQTT topic
MQTT.subscribe('ivanlab/solaris/C/2', handleMqttMessage); // Replace 'your/topic/diff' with the actual topic

function Loop() {
    let tempOUT, tempINT, pump;
    try {
        tempINT = Shelly.getComponentStatus('Temperature', 100).tC; 
    } catch (e) {
        print(e);
    }
    try {
        tempOUT = Shelly.getComponentStatus('Temperature', 101).tC;
    } catch (e) {
        print(e);
    }

    if (tempINT !== null && tempOUT !== null) { // Check for valid temperatures
        print(tempOUT - tempINT);
        pump = (tempOUT - tempINT > diff) ? "on" : "off";
        print("tempOUT: " + tempOUT);
        print("tempINT: " + tempINT);
        print("pump: " + pump);
        print("diff: " + diff);
        publishTemperature(tempOUT, tempINT, pump, diff);
        // Call the function to activate the relay output
        activateRelay(pump);
    };
    
}

Timer.set(CONFIG.scanInterval, true, Loop);
