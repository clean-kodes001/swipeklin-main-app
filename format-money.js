const moneyFormat = (value) => {
    const hasDecimal = value % 1 !== 0;
    return new Intl.NumberFormat(undefined, {
        minimumFractionDigits: hasDecimal ? 2 : 0,
        maximumFractionDigits: hasDecimal ? 2 : 0
    }).format(value);
}

export default moneyFormat;