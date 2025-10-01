import './App.css'
import { createChart } from './graph';
import { SciChartReact } from 'scichart-react';


function App() {


    return (
        <div className='App'>
            <SciChartReact initChart={createChart} style={{ width: "800px", height: "600px" }} />
        </div>
    );
}

export default App;

