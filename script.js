let stepsList = [];
let currentStep = 0;
let storedData = null;
let finalPartitions = null;

// INPUT
function getInput() {
    let states = document.getElementById("states").value.split(",").map(s => s.trim());
    let alphabet = document.getElementById("alphabet").value.split(",").map(s => s.trim());
    let startState = document.getElementById("startState").value.trim();
    let finalStates = document.getElementById("finalStates").value.split(",").map(s => s.trim());
    let lines = document.getElementById("transitions").value.trim().split("\n");

    let transitions = {};
    states.forEach(s => transitions[s] = {});

    for (let line of lines) {
        let [left, right] = line.split("=");
        let [state, symbol] = left.split(",");

        transitions[state.trim()][symbol.trim()] = right.trim();
    }

    return { states, alphabet, startState, finalStates, transitions };
}

// START PROCESS
function startProcess() {
    document.getElementById("steps").innerHTML = "";
    stepsList = [];
    currentStep = 0;

    storedData = getInput();

    drawGraph(storedData, "cyOriginal");

    generateSteps(storedData);
}

// NEXT STEP BUTTON
function nextStep() {
    if (currentStep < stepsList.length) {
        let p = document.createElement("p");
        p.innerText = stepsList[currentStep];
        document.getElementById("steps").appendChild(p);
        currentStep++;

        // last step → draw minimized DFA
        if (currentStep === stepsList.length) {
            let minimized = buildMinimizedDFA(finalPartitions, storedData);
            drawGraph(minimized, "cyMin");
        }
    }
}

// GENERATE STEPS (NO AUTO RUN)
function generateSteps(data) {

    let { states, alphabet, finalStates, transitions } = data;

    stepsList.push("Using Myhill-Nerode: Equivalent states behave the same.");

    let partitions = [
        finalStates,
        states.filter(s => !finalStates.includes(s))
    ];

    stepsList.push("Initial Partition: " + JSON.stringify(partitions));

    let changed = true;

    while (changed) {
        changed = false;
        let newPartitions = [];

        for (let group of partitions) {

            let subGroups = {};

            for (let state of group) {
                let key = alphabet.map(symbol => {
                    let next = transitions[state][symbol];
                    return partitions.findIndex(p => p.includes(next));
                }).join(",");

                if (!subGroups[key]) subGroups[key] = [];
                subGroups[key].push(state);
            }

            let values = Object.values(subGroups);

            if (values.length > 1) {

                let explanation = "";

                for (let state of group) {
                    explanation += `\n${state}: `;
                    explanation += alphabet.map(symbol => {
                        let next = transitions[state][symbol];
                        let index = partitions.findIndex(p => p.includes(next));
                        return `${symbol}→G${index}`;
                    }).join(", ");
                }

                stepsList.push(
                    "Splitting " + JSON.stringify(group) +
                    " because:\n" + explanation +
                    "\nResult → " + JSON.stringify(values)
                );

                changed = true;
            }

            newPartitions.push(...values);
        }

        partitions = newPartitions;
    }

    stepsList.push("Final Partitions: " + JSON.stringify(partitions));

    finalPartitions = partitions;
}

// GRAPH
function drawGraph(data, id) {

    let elements = [];

    data.states.forEach(s => {
        elements.push({ data: { id: s, label: s } });
    });

    for (let s in data.transitions) {
        for (let sym in data.transitions[s]) {
            elements.push({
                data: {
                    id: s + sym + id,
                    source: s,
                    target: data.transitions[s][sym],
                    label: sym
                }
            });
        }
    }

    cytoscape({
        container: document.getElementById(id),
        elements: elements,
        style: [
            {
        selector: 'node',
        style: {
            'label': 'data(label)',   // THIS shows state names
            'text-valign': 'center',
            'text-halign': 'center',
            'color': '#ffffff',
            'font-size': '14px',
            'font-weight': 'bold',
            'background-color': '#3b82f6',
            'width': '50px',
            'height': '50px',
            'text-outline-width': 2,
            'text-outline-color': '#1e293b'
        }
    },
    {
        selector: 'edge',
        style: {
            'label': 'data(label)',
            'font-size': '12px',
            'color': '#111',
            'curve-style': 'bezier',
            'target-arrow-shape': 'triangle',
            'line-color': '#94a3b8',
            'target-arrow-color': '#94a3b8'
        }
    }
        ],
        layout: { name: 'circle' }
    });
}

// BUILD MIN DFA
function buildMinimizedDFA(partitions, data) {

    let newStates = partitions.map(p => p.join("_"));
    let newTransitions = {};

    partitions.forEach(group => {
        let rep = group[0];
        let name = group.join("_");

        newTransitions[name] = {};

        data.alphabet.forEach(sym => {
            let target = data.transitions[rep][sym];
            let targetGroup = partitions.find(p => p.includes(target));
            newTransitions[name][sym] = targetGroup.join("_");
        });
    });

    return { states: newStates, transitions: newTransitions };
}