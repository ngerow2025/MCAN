import './App.css'
import { createChart } from './graph';
import { SciChartReact } from 'scichart-react';


function App() {


    return (
        <div className='App'>
            <SciChartReact initChart={createChart} />
        </div>
    );
}

export default App;

